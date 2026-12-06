
import { useState } from 'react';
import type { Asset, Operation } from '../types';


type SimulationUnit = 'weeks' | 'months' | 'years';

const maxDuration = { weeks: 5218, months: 1200, years: 100 };

type Balances = Map<number | null, number>;
const UNASSIGNED_CASH = null;
const VALUE = 0;
const FIXED_CHANGE = 1;
const PERCENT_CHANGE = 2;
const DAY = 24 * 60 * 60 * 1000; //date calculations use milliseconds
const scheduleCode = { once: 0, daily: 1, weekly: 2, biweekly: 3, monthly: 4, quarterly: 5, yearly: 6 };

interface SimulationProps {
    assets: Asset[];
    clientId: number;
    clientPassword: string;
    onCurrentWorth: (values: Record<number, string>) => void;
}

const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const money = (cents: number) => currency.format(cents / 100);

export default function Simulation({ assets, clientId, clientPassword, onCurrentWorth }: SimulationProps) {
    const [duration, setDuration] = useState('4');
    const [unit, setUnit] = useState<SimulationUnit>('weeks');
    const [result, setResult] = useState<ReturnType<typeof runSimulation> | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSimulation = async () => {
        const length = Number(duration);
        setResult(null);
        setError('');
        setLoading(true);

        try {
            const operations: Operation[] = [];
            for (const asset of assets) {
                const payload = { clientId, clientPassword, assetId: asset.id };
                const response = await fetch('http://localhost:8080/api/operations/get', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    setError('Could not load operations for ' + asset.name + '.');
                    return;
                }

                const assetOperations: Operation[] = await response.json();
                operations.push(...assetOperations);
            }

            if (operations.length === 0) {
                setError('This scenario has no operations to simulate.');
                return;
            }

            const simulation = runSimulation(assets, operations, length, unit);
            setResult(simulation);

            // Sends starting values to the FinancialInfo asset table.
            const values: Record<number, string> = {};
            for (const row of simulation.rows) {
                values[row.id] = money(row.opening);
            }
            onCurrentWorth(values);

        } catch (error) {
            console.error('Error running simulation:', error);
            setError('Could not run the simulation. Check the connection and scenario operations.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Simulation</h2>
            <form className="form" onSubmit={event => { event.preventDefault(); handleSimulation(); }} onChange={() => { setResult(null); setError(''); }}>
                <div className="form-group">
                    <label htmlFor="simulation-length">Simulation length</label>
                    <input id="simulation-length" type="number" min="1" max={maxDuration[unit]} step="1" required value={duration} disabled={loading} onChange={event => setDuration(event.target.value)} />
                </div>

                <div className="form-group">
                    <label htmlFor="simulation-unit">Time unit</label>
                    <select id="simulation-unit" value={unit} disabled={loading} onChange={event => setUnit(event.target.value as SimulationUnit)}>
                        <option value="weeks">Weeks</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                    </select>
                </div>

                <button type="submit" className="button" disabled={loading || !assets.length}>
                    {loading ? 'Running simulation…' : 'Run simulation'}
                </button>
            </form>
            {error && <p role="alert">{error}</p>}
            {result && (
                <div className="table-wrap">
                    <table>
                        <caption>Simulation after {duration} {unit}</caption>
                        <thead><tr><th>Asset</th><th>Starting balance</th><th>Projected balance</th></tr></thead>
                        <tbody>
                            {result.rows.map(row => (
                                <tr key={row.id}><th scope="row">{row.name}</th>
                                    <td>{money(row.opening)}</td><td>{money(row.closing)}</td></tr>
                            ))}
                            {result.hasUnassignedCash && <tr><th scope="row">Unassigned cash</th>
                                <td>{money(0)}</td><td>{money(result.unassignedCash)}</td></tr>}
                        </tbody>
                        <tfoot><tr><th scope="row">Net worth</th><td>{money(result.openingTotal)}</td>
                            <td>{money(result.closingTotal)}</td></tr></tfoot>
                    </table>
                </div>
            )}
        </div>
    );
}

//runs all calculations and returns results 
function runSimulation(assets: Asset[], operations: Operation[], duration: number,
    unit: SimulationUnit, today = new Date()) {

    const start = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const end = simulationEndDate(start, duration, unit);
    const values = operations.filter(operation => operation.type === VALUE);
    const currentBalances = startingBalances(values);
    const rules = scheduledRules(operations);

    // Goes through each day and applies rules when they are due.
    const totalDays = (end - start.getTime()) / DAY;
    for (let day = 0; day <= totalDays; day++) {
        for (const rule of rules) {
            if (isDue(rule.schedule, start, day)) {
                applyRule(rule, currentBalances);
            }
        }
    }

    return summarizeBalances(assets, values, currentBalances, rules);
}

//helper function to find when the simulation should stop
function simulationEndDate(start: Date, duration: number, unit: SimulationUnit) {
    switch (unit) {
        case 'weeks': return start.getTime() + duration * 7 * DAY;
        case 'months': return addMonths(start, duration);
        case 'years': return addMonths(start, duration * 12);
    }
}

//calculates dates for month based operations
function addMonths(start: Date, months: number) {
    const year = start.getUTCFullYear();
    const targetMonth = start.getUTCMonth() + months;
    const lastDay = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
    const dueDay = Math.min(start.getUTCDate(), lastDay);
    return Date.UTC(year, targetMonth, dueDay);
}

//sets up starting balance
function startingBalances(values: Operation[]) {
    const currentBalances: Balances = new Map();
    currentBalances.set(UNASSIGNED_CASH, 0);

    for (const value of values) {
        currentBalances.set(value.id, value.worth * 100);
    }

    return currentBalances;
}

//finds and checks scheduled operations
function scheduledRules(operations: Operation[]) {
    const rules = operations.filter(operation => operation.type !== VALUE);
    for (const rule of rules) {
        const knownType = rule.type === FIXED_CHANGE || rule.type === PERCENT_CHANGE;
        const schedule = rule.schedule;

        if (!knownType || schedule === null || schedule < 0 || schedule > 6) {
            throw new Error('Unsupported type or schedule on operation ' + rule.id + '.');
        }

        if (rule.type === PERCENT_CHANGE && rule.targetId === null) {
            throw new Error('Choose a balance for the percentage change.');
        }
    }
    return rules.sort((first, second) => first.id - second.id);
}

//checks whether a rule should run on this day.
function isDue(schedule: number | null, start: Date, day: number) {

    if (day === 0) return schedule === scheduleCode.once;

    switch (schedule) {
        case scheduleCode.daily: return true;
        case scheduleCode.weekly: return day % 7 === 0;
        case scheduleCode.biweekly: return day % 14 === 0;
        case scheduleCode.monthly: return isMonthDue(start, day, 1);
        case scheduleCode.quarterly: return isMonthDue(start, day, 3);
        case scheduleCode.yearly: return isMonthDue(start, day, 12);
        default: return false;
    }
}

//checks whether a month based rule is due.
function isMonthDue(start: Date, day: number, interval: number) {

    const date = new Date(start.getTime() + day * DAY);
    const yearsPassed = date.getUTCFullYear() - start.getUTCFullYear();
    const monthsPassed = yearsPassed * 12 + date.getUTCMonth() - start.getUTCMonth();

    return monthsPassed > 0 && monthsPassed % interval === 0 &&
        date.getTime() === addMonths(start, monthsPassed);
}

//sets up starting balances in cents.
function applyRule(rule: Operation, currentBalances: Balances) {
    if (!currentBalances.has(rule.targetId) ||
        (rule.sourceId !== null && !currentBalances.has(rule.sourceId))) {
        throw new Error('This rule refers to a missing balance.');
    }

    const targetBalance = currentBalances.get(rule.targetId)!;
    let changeInCents = rule.worth * 100;

    if (rule.type === PERCENT_CHANGE) {
        changeInCents = Math.round(targetBalance * rule.worth / 100);
    }

    currentBalances.set(rule.targetId, targetBalance + changeInCents);

    if (rule.sourceId !== null) {
        const sourceBalance = currentBalances.get(rule.sourceId)!;
        currentBalances.set(rule.sourceId, sourceBalance - changeInCents);
    }
}

//returns starting and projected balances for page
function summarizeBalances(assets: Asset[], values: Operation[], currentBalances: Balances, rules: Operation[]) {
    const unassignedCash = currentBalances.get(UNASSIGNED_CASH)!;
    let openingTotal = 0;
    let closingTotal = unassignedCash;
    const rows = assets.map(asset => {
        const assetValues = values.filter(value => value.assetId === asset.id);
        let opening = 0;
        let closing = 0;
        for (const value of assetValues) {
            opening += value.worth * 100;
            closing += currentBalances.get(value.id)!;
        }
        openingTotal += opening;
        closingTotal += closing;
        return { id: asset.id, name: asset.name, opening, closing };
    });
    const hasUnassignedCash = rules.some(rule => rule.targetId === UNASSIGNED_CASH);
    return { rows, unassignedCash, hasUnassignedCash, openingTotal, closingTotal };
}



