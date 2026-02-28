import React from 'react';

const DemoBanner: React.FC = () => {
    if (import.meta.env.VITE_DEMO_MODE !== 'true') return null;

    return (
        <div style={{
            backgroundColor: '#ff9800',
            color: 'white',
            textAlign: 'center',
            padding: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
            🚀 DEMO MODE ACTIVE - Data resets weekly. Real logins are disabled.
        </div>
    );
};

export default DemoBanner;
