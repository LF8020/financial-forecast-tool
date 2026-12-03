import React, { useState } from 'react';

import type { Client } from '../types';

import './Login.css';

const COUNTRY_CODES = [
    { code: '+1', country: '(CA/US)' },
    { code: '+44', country: '(UK)' },
    { code: '+61', country: '(AU)' },
]

export default function Login({ onLoginSuccess }: { onLoginSuccess: (client: Client) => void }) {

    const [isLogin, setIsLogin] = React.useState(true);

    //register form
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [countryCode, setCountryCode] = useState(COUNTRY_CODES[0].code);
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');

    //login form
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);

        if(digits.length === 0 ) {
            setPhone('');
        } else if (digits.length < 4) {
            setPhone(`(${digits}`);
        } else if (digits.length < 7) {
            setPhone(`(${digits.slice(0, 3)}) ${digits.slice(3)}`);
        } else {
            setPhone(`(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`);
        }
    };



    const handleRegister = async () => {

        const formattedPhone = `${countryCode} ${phone}`;

        const newClient: Client = {
            name,
            email,
            phone: formattedPhone,
            password
        };
        console.log(newClient);
        try {
            const response = await fetch('http://localhost:8080/api/clients/api/clients', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newClient)
            });

            if (response.ok) {
                const savedClient = await response.json();
                const clientData = {
                    ...savedClient,
                    password: password
                };
                onLoginSuccess(clientData);
                console.log('Client registered successfully');
            } else {
                console.error('Failed to register client');
            }
        } catch (error) {
            console.error('Error occurred while registering client:', error);
        }
    }



    const handleLogin = async () => {
        const loginData = { email: loginEmail, password: loginPassword };
        try{
            const response = await fetch('http://localhost:8080/api/clients/api/clients/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(loginData)
            });

            if (response.ok) {
                const client = await response.json();

                const clientData = {
                    ...client,
                    password: loginPassword
                };
                onLoginSuccess(clientData);
                console.log("logged in client", clientData);
            } else {
                console.error('Failed to login client');
            }
        } catch (error) {
            console.error('Error occurred while logging in client:', error);
        }
        console.log(loginData);
    }

    return (
        <div className='container'>
            {isLogin ? (
                <div className='card'>
                    <h1>Login</h1>
                    <form className='form' onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>

                        <div className='form-group'>
                            <label htmlFor="email">Email:</label>
                            <input type="text" id="email" name="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password:</label>
                            <input type="password" id="password" name="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required />
                        </div>

                        <button className='button' type="submit">Login</button>
                    </form>
                    <div className="page-switch">
                        <span>Don't have an account?</span>
                        <button type="button" onClick={() => setIsLogin(!isLogin)}>
                            {isLogin ? 'Register' : 'Login'}
                        </button>
                    </div>
                </div>
            ) : (
                <div className='card'>
                    <h1>Register</h1>
                    <form className='form' onSubmit={(e) => { e.preventDefault(); handleRegister(); }}>
                        <div className="form-group">
                            <label htmlFor="name">Name:</label>
                            <input type="text" id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">Email:</label>
                            <input type="email" id="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>

                        <div className="form-group">
                            <label htmlFor="phone">Phone:</label>
                            <div className="phone-input-group">
                                <select
                                    id="countryCode"
                                    name="countryCode"
                                    className="country-code-select"
                                    value={countryCode}
                                    onChange={(e) => setCountryCode(e.target.value)}
                                >
                                    {COUNTRY_CODES.map((c) => (
                                        <option key={c.code} value={c.code}>
                                            {c.code} {c.country}
                                        </option>
                                    ))}
                                </select>
                                <input type="tel" id="phone" name="phone" placeholder="(123) 456-7890" value={phone} onChange={handlePhoneChange} maxLength={14} minLength={14} required />
                            </div>
                            
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password:</label>
                            <input type="password" id="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        </div>

                        <button className='button' type="submit">Register</button>
                    </form>
                    <div className="page-switch">
                        <span>Already have an account?</span>
                        <button type="button" onClick={() => setIsLogin(!isLogin)}>
                            {isLogin ? 'Register' : 'Login'}
                        </button>
                    </div>
                </div>
            )}


        </div>
    );
}