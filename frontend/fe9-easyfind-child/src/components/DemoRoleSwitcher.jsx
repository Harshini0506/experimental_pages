import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const DemoRoleSwitcher = () => {
    const { loginAsDemo } = useAuth();
    const navigate = useNavigate();
    const defaultRole = import.meta.env.VITE_DEMO_DEFAULT_ROLE;

    const handleLogin = async (role) => {
        await loginAsDemo(role);
        navigate('/'); // Redirect to home after login
    };

    React.useEffect(() => {
        if (defaultRole) {
            handleLogin(defaultRole);
        }
    }, [defaultRole]);

    if (defaultRole) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
                <div className="text-white text-xl font-semibold animate-pulse">
                    Logging in as {defaultRole}...
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flexitems-center justify-center bg-black bg-opacity-50 backdrop-blur-sm flex flex-col items-center pt-20">
            <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full text-center border border-gray-100">
                <div className="mb-6">
                    <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded-full uppercase tracking-wide">Demo Mode</span>
                </div>
                <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Welcome to EasyFind</h2>
                <p className="text-gray-500 mb-8">Select a role to explore the platform without credentials.</p>

                <div className="space-y-4">
                    <button
                        onClick={() => handleLogin('student')}
                        className="w-full group relative flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                        <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                            👤
                        </span>
                        Continue as Student
                    </button>

                    <button
                        onClick={() => handleLogin('security')}
                        className="w-full group relative flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                        <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                            🛡️
                        </span>
                        Continue as Security Officer
                    </button>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-200"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-white text-gray-400">Features</span>
                        </div>
                    </div>

                    <div className="text-left text-xs text-gray-500 space-y-2 px-4">
                        <p>✓ No login required</p>
                        <p>✓ Pre-populated implementation data</p>
                        <p>✓ Email simulation (check console)</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DemoRoleSwitcher;
