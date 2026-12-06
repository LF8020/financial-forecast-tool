
import { useEffect, useState } from 'react';
import { /*useNavigate,*/ useParams, useLocation } from 'react-router-dom';
import './FinancialInfo.css';
import Simulation from '../Simulation/Simulation';

import type { Asset, Scenario } from '../types';



export default function FinancialInfo() {
    // LF: Not used
    // const navigate = useNavigate();
    const {id: scenarioId} = useParams();
    const location = useLocation();

    const client = location.state.client;

    const [scenario] = useState<Scenario | null>(null);
    const [assets, setAssets] = useState<Asset[]>([]);
    const [currentWorth, setCurrentWorth] = useState<Record<number, string>>({});

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');

    useEffect(() => {
        const fetchAssets = async () => {
            try {
                const payload = {
                    clientId: client.id,
                    clientPassword: client.password,
                    scenarioId: Number(scenarioId)
                };
                const response = await fetch('http://localhost:8080/api/assets/get', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });
                const data = await response.json();
                console.log('Fetched assets:', data);
                setAssets(data);
            } catch (error) {
                console.error('Error fetching assets:', error);
            }
        }
        fetchAssets();
    }, [client, scenarioId]);



    // LF: Needs to be redone with new implementation.
    // let totalWorth = 0;
    // let totalMortgage = 0;

    // for (let i = 0; i < assets.length; i++) {
    //     totalWorth += Number(assets[i].worth);
    //     totalMortgage += Number(assets[i].mortgage);
    // }

    const addAsset = async () => {
        if (name.trim() === '') return;

        try {

            const payload = {
                clientId: client.id,
                clientPassword: client.password,
                scenarioId: Number(scenarioId),
                name: name.trim(),
                description: description.trim()
            }
            console.log('Adding asset with payload:', payload);
            const response = await fetch('http://localhost:8080/api/assets', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const createdAsset = await response.json();
                setAssets(prevAssets => [...prevAssets, createdAsset]);

                setName('');
                setDescription('');
            } else {
                console.error('Failed to add asset');
            }

        } catch (error) {
            console.error('Error adding asset:', error);
        }


    };

    const removeAsset = async (id: number) => {
        const payload = {
            clientId: client.id,
            clientPassword: client.password,
            id: id,
            scenarioId: Number(scenarioId)
        }
        console.log('Removing asset with payload:', payload);
        try {
            const response = await fetch(`http://localhost:8080/api/assets`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                setAssets(prevAssets => prevAssets.filter((asset) => asset.id !== id));
            } else {
                console.error('Failed to remove asset');
            }
        } catch (error) {
            console.error('Error removing asset:', error);
        }
    };

    return (
        <div className="info-page">
            <div className="content">

                <div className="card">
                    <h3>{scenario?.name}</h3>
                    <p>{scenario?.description}</p>

                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Asset</th>
                                    <th>Description</th>
                                    <th>Value</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {assets.map((asset) => (
                                    <tr key={asset.id}>
                                        <td>{asset.name}</td>
                                        <td>{asset.description}</td>
                                        {/* LF: Current worth according to simulation will be displayed here. Due to imposed time constraints
                                        by client progress or moreso lack thereof, simulation will have to be rather absurdly simple. */}
                                        <td>{currentWorth[asset.id] ?? '—'}</td>
                                        <td>
                                            <button className="remove" type="button" onClick={() => removeAsset(asset.id)}>
                                                Remove
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {assets.length === 0 && <p>No assets added yet.</p>}

                    {/* <p className="totals">Total Value: ${totalWorth}</p>
                    <p className="totals">Total Loan Balance: ${totalMortgage}</p> */}
                </div>

                <Simulation
                    key={scenarioId}
                    assets={assets}
                    clientId={client.id}
                    clientPassword={client.password}
                    onCurrentWorth={setCurrentWorth}
                />

                <div className="card">
                    <h2>Add an Asset</h2>
                    <form className="form" onSubmit={(e) => { e.preventDefault(); addAsset(); }}>
                        <div className="form-group">
                            <label htmlFor="asset-name">Asset Name:</label>
                            <input id="asset-name" value={name} onChange={(e) => setName(e.target.value)} required />
                        </div>

                        <div className="form-group">
                            <label htmlFor="asset-description">Description:</label>
                            <input id="asset-description" value={description} onChange={(e) => setDescription(e.target.value)} />
                        </div>
                        <button className="button" type="submit">Add Asset</button>
                    </form>
                </div>
            </div>
        </div>
    );
}
