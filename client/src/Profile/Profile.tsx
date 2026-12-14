import { useState } from "react";
import type { Client } from "../types";

import './Profile.css';

const COUNTRY_CODES = [
{ code: '+1', country: '(CA/US)' },
{ code: '+44', country: '(UK)' },
{ code: '+61', country: '(AU)' },
];

const formatLocalPhone = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);

    if (digits.length === 0) {
        return '';
    } else if (digits.length < 4) {
        return `(${digits}`;
    } else if (digits.length < 7) {
        return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else {
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
};

const parseInitialPhone = (fullPhone: string) => {
    const match = fullPhone.trim().match(/^(\+\d{1,3})\s*(.*)$/);
    if (match && COUNTRY_CODES.some((c) => c.code === match[1])) {
        return { code: match[1], local: match[2] };
    }
    return { code: COUNTRY_CODES[0].code, local: fullPhone };
};


interface ProfileProps {
    client: Client;
    onClientUpdate: (updatedClient: Client) => void;
}
export default function Profile({client, onClientUpdate} : ProfileProps) {

    const initialPhone = parseInitialPhone(client.phone);

    const [name, setName] = useState(client.name);
    const [email, setEmail] = useState(client.email);
    const [phoneCode, setPhoneCode] = useState(initialPhone.code);
    const [phone, setPhone] = useState(initialPhone.local);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const [advisorCode, setAdvisorCode] = useState('');
    const [generatedCode, setGeneratedCode] = useState('');

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPhone(formatLocalPhone(e.target.value));
    };


  
    const handleSave = async () => {
    setMessage('');
    setError('');

    if (name.trim().length < 5) {
        setError('Enter a name of at least 5 characters.');
        return;
    }

    const formattedPhone = `${phoneCode} ${phone}`.trim();

    const payload = {
        id: client.id,
        name: name.trim(),
        email: email.trim(),
        phone: formattedPhone,
        password: currentPassword,
        secondPassword: newPassword || currentPassword
    };

    setSaving(true);
        try {
            const response = await fetch('http://localhost:8080/api/clients', {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                setError(response.status === 404
                    ? 'Could not confirm account. Check current password.'
                    : 'Could not save profile. Check entries and try again.');
                return;
            }

            const updatedClient = await response.json();
            onClientUpdate({ ...updatedClient, password: newPassword || currentPassword });
            setName(updatedClient.name);
            setEmail(updatedClient.email);
            const parsedPhone = parseInitialPhone(updatedClient.phone);
            setPhoneCode(parsedPhone.code);
            setPhone(parsedPhone.local);
            setCurrentPassword('');
            setNewPassword('');
            setMessage('Client details saved.');
        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleRemoveAdvisor = async () => {
        setError('');
        setMessage('');


        setSaving(true);
        try {
            const response = await fetch('http://localhost:8080/api/clients/remove-advisor', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: client.id,
                    password: client.password
                })
            });

            if (!response.ok) {
                setError('Could not remove advisor. ');
                return;
            }

            onClientUpdate({ ...client, advisor: null });
            setMessage('Advisor removed.');
        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleAddAdvisor = async () => {
        setError('');
        setMessage('');

        const hash = advisorCode.trim();
       if(!hash){
        setError('Enter the advisor code.');
        return;
       }

       setSaving(true);
       try {
         const response = await fetch('http://localhost:8080/api/clients/add-advisor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: client.id,
                password: client.password,
                hash
            })
        });

        if(!response.ok){
            if(response.status === 404){
                const body = await response.json().catch(() => null);
                setError(body?.message ?? 'Advisor not found or password incorrect.');
            } else {
                setError('Could not add advisor. Check the advisor code and your password.');
            }
            return;
        }
            const updated = await response.json();
            if (!updated.advisor) {
                setError('Could not add advisor. Try again.');
                return;
            }
            onClientUpdate({ ...client, advisor: { id: updated.advisor.id, name: updated.advisor.name } });
            setAdvisorCode('');
            setMessage(`${updated.advisor.name} is now your advisor.`);
        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleGenerateCode = async () => {
    setError('');
    setMessage('');

    setSaving(true);
    try {
        const response = await fetch('http://localhost:8080/api/clients/get-hash', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: client.id,
                password: client.password
            })
        });

        if (!response.ok) {
            setError('Could not generate a code.');
            return;
        }

        setGeneratedCode((await response.text()).trim());

    } catch {
        setError('Could not reach the server. Try again.');
    } finally {
        setSaving(false);
    }
    };

    const handleRemoveCode = async () => {
        setError('');
        setMessage('');

        setSaving(true);
        try {
            const response = await fetch('http://localhost:8080/api/clients/remove-hash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: client.id,
                    password: client.password
                })
            });

            if (!response.ok) {
                setError('Could not remove the code.');
                return;
            }

            setGeneratedCode('');
            setMessage('Code removed successfully.');

        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setSaving(false);
        }
    }
    



    return (
        <div className='client-details-page'>
            <div className='content'>
                <div className='card'>
                    <h1>Client Details</h1>

                    <form className='form' onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
                        <div className='details-fields'>
                            <div className='form-group'>
                                <label htmlFor="client-name">Name:</label>
                                <input type="text" id="client-name" value={name} onChange={(e) => setName(e.target.value)} minLength={5} maxLength={99} required />
                            </div>

                            <div className='form-group'>
                                <label htmlFor="client-email">Email:</label>
                                <input type="email" id="client-email" value={email} onChange={(e) => setEmail(e.target.value)} minLength={5} maxLength={99} required />
                            </div>

                            <div className='form-group'>
                                <label htmlFor="client-phone">Phone:</label>
                                <div className="phone-input-group">
                                    <select
                                        id="countryCode"
                                        name="countryCode"
                                        className="country-code-select"
                                        value={phoneCode}
                                        onChange={(e) => setPhoneCode(e.target.value)}
                                    >
                                        {COUNTRY_CODES.map((c) => (
                                            <option key={c.code} value={c.code}>
                                                {c.code} {c.country}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        type="tel"
                                        id="client-phone"
                                        name="phone"
                                        placeholder="(123) 456-7890"
                                        value={phone}
                                        onChange={handlePhoneChange}
                                        maxLength={14}
                                        minLength={14}
                                        required
                                    />
                                </div>
                            </div>
                            <div className='form-group'>
                                <label htmlFor="client-current-password">Current Password:</label>
                                <input type="password" id="client-current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required />
                            </div>

                            <div className='form-group'>
                                <label htmlFor="client-new-password">New Password (optional):</label>
                                <input type="password" id="client-new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={5} maxLength={99} />
                            </div>

                            <div className='advisor-section'>
                                <h2>Advisor</h2>
                                <p>{client.advisor?.name || 'No advisor assigned.'}</p>

                                {client.advisor ? (
                                    <button className='button' type="button" onClick={handleRemoveAdvisor} disabled={saving}>
                                        Remove Advisor
                                    </button>
                                ) : (
                                    <>
                                        <div className='form-group'>
                                            <h3>Advisor Code:</h3>

                                            <input
                                                type="text"
                                                id="advisor-code"
                                                value={advisorCode}
                                                onChange={(e) => setAdvisorCode(e.target.value)}
                                                onKeyDown={(e) => {
                                                
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleAddAdvisor();
                                                    }
                                                }}
                                                maxLength={99}
                                                autoComplete="off"
                                                aria-describedby="advisor-code-help"
                                            />
                                        </div>
                                        <button className='button' type="button" onClick={handleAddAdvisor} disabled={saving}>
                                            Add Advisor
                                        </button>
                                    </>
                                )}

                                <div className='advisor-share'>
                                    <h3>Generate your Advisor Code</h3>
                                    <button className='button' type="button" onClick={handleGenerateCode} disabled={saving}>
                                        Generate Advisor Code
                                    </button>
                                    {generatedCode && (
                                        <div className='form-group'>
                                            <label htmlFor="generated-code">Your Advisor Code:</label>
                                            <input type="text" id="generated-code" value={generatedCode} onFocus={(e) => e.target.select()} readOnly />
                                        </div>
                                    )}
                                    <button className='button' type="button" onClick={handleRemoveCode} disabled={saving}>
                                        Remove Advisor Code
                                    </button>
                                </div>
                            </div>

                            <button className='button' type="submit" disabled={saving}>Save Changes</button>
                        </div>
                        
                        {error && <p className='error' role="alert">{error}</p>}
                        {message && <p className='success' role="status">{message}</p>}
                    </form>
                </div>
            </div>
        </div>
    );
}