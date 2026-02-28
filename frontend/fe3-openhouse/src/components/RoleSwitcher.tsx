import React from 'react';

const DEMO_USERS = [
    {
        name: 'Demo Student 1',
        email: 'student.demo1@vnrvjiet.in',
        picture: 'https://api.dicebear.com/7.x/notionists/svg?seed=Felix',
        role: 'Student'
    },
    {
        name: 'Demo Student 2',
        email: 'student.demo2@vnrvjiet.in',
        picture: 'https://api.dicebear.com/7.x/notionists/svg?seed=Aneka',
        role: 'Student'
    }
];

interface RoleSwitcherProps {
    onSelect: (user: any) => void;
}

const RoleSwitcher: React.FC<RoleSwitcherProps> = ({ onSelect }) => {
    const handleSelect = (user: any) => {
        // Set cookie for backend compatibility
        const userCookie = encodeURIComponent(JSON.stringify({
            email: user.email,
            name: user.name,
            picture: user.picture
        }));
        document.cookie = `user=${userCookie}; path=/; max-age=604800`; // 7 days

        onSelect(user);
    };

    return (
        <div className="flex flex-col items-center gap-6 p-8 bg-white/20 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl max-w-2xl w-full mx-auto">
            <h2 className="text-3xl font-extrabold text-white mb-2 text-center drop-shadow-md">
                Select a Demo Role
            </h2>
            <p className="text-white/80 mb-6 text-center text-sm">
                Explore the application as different users without a real login.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                {DEMO_USERS.map((user) => (
                    <button
                        key={user.email}
                        onClick={() => handleSelect(user)}
                        className="group relative flex items-center gap-4 p-4 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 rounded-2xl transition-all duration-300 text-left"
                    >
                        <img
                            src={user.picture}
                            alt={user.name}
                            className="w-12 h-12 rounded-full border-2 border-white/30 group-hover:scale-110 transition-transform duration-300"
                        />
                        <div>
                            <div className="text-white font-bold group-hover:text-cyan-300 transition-colors">
                                {user.name}
                            </div>
                            <div className="text-white/60 text-xs font-medium uppercase tracking-wider">
                                {user.role}
                            </div>
                        </div>
                        <div className="absolute right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-white text-xl">→</span>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default RoleSwitcher;
