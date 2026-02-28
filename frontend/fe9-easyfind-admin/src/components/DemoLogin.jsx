import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const BE_URL = import.meta.env.VITE_EASYFIND_BACKEND_URL;

const DemoLogin = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleLogin = async (roleOverride) => {
        setLoading(true);
        setError(null);
        try {
            const roleToUse = typeof roleOverride === 'string' ? roleOverride : 'admin';
            console.log(`🎭 Logging in as Demo ${roleToUse}...`);

            const res = await fetch(`${BE_URL}/auth/demo/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: roleToUse }),
                credentials: "include"
            });

            if (!res.ok) throw new Error("Demo login failed");

            const data = await res.json();
            console.log("✅ Demo login success:", data);

            navigate('/admin'); // Redirect to dashboard

        } catch (err) {
            console.error("❌ Demo Login Error:", err);
            setError("Failed to login as Demo Admin. Check console.");
        } finally {
            setLoading(false);
        }
    };

    const defaultRole = import.meta.env.VITE_DEMO_DEFAULT_ROLE;

    React.useEffect(() => {
        if (defaultRole) {
            handleLogin(defaultRole);
        }
    }, [defaultRole]);

    if (defaultRole) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100vh',
                flexDirection: 'column',
                backgroundColor: '#f3f4f6'
            }}>
                <div style={{ color: '#4b5563', fontSize: '1.25rem', fontWeight: '500' }}>
                    Logging in as {defaultRole}...
                </div>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            flexDirection: 'column',
            backgroundColor: '#f3f4f6'
        }}>
            <div style={{
                background: 'white',
                padding: '2rem',
                borderRadius: '1rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                textAlign: 'center',
                maxWidth: '400px',
                width: '100%'
            }}>
                <h2 style={{ marginBottom: '1rem', color: '#1f2937' }}>Admin Demo Mode</h2>
                <p style={{ marginBottom: '2rem', color: '#6b7280' }}>
                    Access the admin panel without credentials.
                </p>

                <button
                    onClick={handleLogin}
                    disabled={loading}
                    style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: '#4f46e5',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.5rem',
                        fontSize: '1rem',
                        fontWeight: '500',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.7 : 1
                    }}
                >
                    {loading ? 'Logging in...' : 'Enter as Admin'}
                </button>

                {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
            </div>
        </div>
    );
};

export default DemoLogin;
