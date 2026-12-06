
import type { Scenario, ScenarioRequest } from "../types";
import { useNavigate, useParams, useLocation } from "react-router-dom";

import './Scenario.css';


import { useEffect, useState } from "react";

interface ScenarioProps {
  clientid?: number;
  clientPassword?: string;
  clientName?: string;
}

interface ScenarioLocationState {
    clientId?: number;
    clientPassword?: string;
    clientName?: string;
}


export default function Scenario({ clientid, clientPassword, clientName }: ScenarioProps) {

    const navigate = useNavigate();
    const {id} = useParams();
    const location = useLocation();
    const state = (location.state as ScenarioLocationState | null) ?? {} ;

    const activeClientId = clientid ?? state.clientId ?? Number(id);
    const activePassword = clientPassword ?? state.clientPassword ?? "";
    const activeClientName = clientName ?? state.clientName;

    const [scenarios, setScenarios] = useState<Scenario[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const [newDescription, setNewDescription] = useState('');

    useEffect(() => {
        const fetchScenarios = async () => {
                    const payload: ScenarioRequest = {
                        clientId: activeClientId,
                        clientPassword: activePassword
                    };
        
                    try {
                        const response = await fetch('http://localhost:8080/api/scenarios/get', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(payload)
                        });
        
                        if (response.ok) {
                            const data: Scenario[] = await response.json();
                            setScenarios(data);
                            console.log('Scenarios fetched successfully');
                        } else {
                            console.error('Failed to fetch scenarios');
                        }
        
                    } catch (error) {
                        console.error(error);
                    }
                };
        fetchScenarios();
    }, [activeClientId, activePassword]);

    const handleCreateScenario = async () => {
        const payload = {
            clientId: activeClientId,
            clientPassword: activePassword,
            name: newName,
            description: newDescription,
            locked: false
        };
        try {
            const response = await fetch('http://localhost:8080/api/scenarios', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const createdScenario: Scenario = await response.json();

                setScenarios(prev => [...prev, createdScenario]);
                setNewName('');
                setNewDescription('');
                setIsCreating(false);

                console.log('Scenario created successfully');
            } else {
                console.error('Failed to create scenario');
            }

        } catch (error) {
            console.error(error);
        }
    };

    //open scenario
    const handleScenarioClick = (scenario: Scenario) => {
        navigate(`/scenario/${scenario.id}`, {
            state: {
                client: {
                    id: activeClientId,
                    password: activePassword
                }
            }
        });
    };

    const deleteScenario = async (scenarioId: number) => {
        const payload = {
            id: scenarioId,
            clientId: activeClientId,
            clientPassword: activePassword
        }
        try {
            const response = await fetch(`http://localhost:8080/api/scenarios`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                setScenarios(prev => prev.filter(scenario => scenario.id !== scenarioId));
                console.log('Scenario deleted successfully');
            } else {
                console.error('Failed to delete scenario');
            }
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className='scenario-page'>
        <div className='card'>
                    <h2>{activeClientName ? `${activeClientName}'s` : ''} Scenarios</h2>
                    

                    {scenarios.length === 0 && <p>No scenarios available.</p>}

                    <ul className='scenario-list'>
                        {scenarios.map((scenario) => (
                            <li key={scenario.id}>
                                <button type="button" onClick={() => handleScenarioClick(scenario)}>
                                    {scenario.name}
                                </button>
                                <button className='delete-button' type="button" onClick={() => deleteScenario(scenario.id)}>
                                    Delete
                                </button>
                            </li>
                        ))}
                    </ul>

                    {!isCreating && (
                        <button className='button' type="button" onClick={() => setIsCreating(true)}>
                            Create New Scenario
                        </button>
                    )}

                    {isCreating && (
                        <form className='form' onSubmit={(e) => { e.preventDefault(); handleCreateScenario(); }}>

                            <div className='form-group'>
                                <label htmlFor="scenario-name">Scenario Name:</label>
                                <input
                                    type="text"
                                    id="scenario-name"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    maxLength={49}
                                    required
                                />
                            </div>

                            <div className='form-group'>
                                <label htmlFor="scenario-description">Description:</label>
                                <input
                                    type="text"
                                    id="scenario-description"
                                    value={newDescription}
                                    onChange={(e) => setNewDescription(e.target.value)}
                                    maxLength={255}
                                    required
                                />
                            </div>

                            <button className='button' type="submit" >Create</button>

                            <button className='back' type="button" onClick={() => setIsCreating(false)}>
                                Cancel
                            </button>

                        </form>
                    )}
                </div>
        </div>
    )
}
    