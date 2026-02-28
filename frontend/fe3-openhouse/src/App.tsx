import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { MessageCircle, PlayCircle, ThumbsUp, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import ProjectModal from './components/ProjectModal';
import Navbar from './components/Navbar';
import { Project } from './types';
// import handleCredentialResponse from './components/handleCrendentialResponse';
import MyProjects from './components/MyProjects';
import Upload from './components/Upload';
import DemoBanner from './components/DemoBanner';
import RoleSwitcher from './components/RoleSwitcher';
import './App.css';
import bgImage from './images/12.png'; // adjust the path if you're in a subfolder


declare global {
  interface Window {
    google: any;
  }
}

const API_URL = `${import.meta.env.VITE_API_URL || ''}`;
// shuffleArray function removed as it's unused

// Randomize the order



export interface User {
  name: string;
  email: string;
  picture: string;
}


// SSO: Always check auth-server for user state
async function fetchUserFromAuthServer(): Promise<User | null> {
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

  if (isDemoMode) {
    // Check local cookie if we're in demo mode to avoid flickering
    const cookie = document.cookie.split('; ').find(row => row.startsWith('user='));
    if (cookie) {
      try {
        const userData = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
        return userData;
      } catch (e) {
        console.error("Failed to parse user cookie", e);
      }
    }
  }

  try {
    const res = await fetch(`${import.meta.env.VITE_AUTH_SERVER_URL || ''}/check-auth`, {
      method: 'GET',
      credentials: 'include',
    });
    const data = await res.json();
    if (data.logged_in && data.user) {
      return data.user;
    }
    return null;
  } catch (err) {
    if (!isDemoMode) {
      console.error('Failed to fetch user from auth-server:', err);
    }
    return null;
  }
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null); // Track selected project for modal
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // SSO: On mount, check auth-server for user
  useEffect(() => {
    // In demo mode, we might first check if there's a cached user or just let it hit the auth server
    // For a better experience, we check the auth server, but RoleSwitcher will set the state if it fails.
    fetchUserFromAuthServer().then(setUser);
  }, []);
  useEffect(() => {
    if (user || import.meta.env.VITE_DEMO_MODE === 'true') return;

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google?.accounts?.id && document.getElementById("google-login-button")) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
        });

        window.google.accounts.id.renderButton(
          document.getElementById("google-login-button"),
          {
            theme: "outline",
            size: "large",
            text: "signin_with",
            shape: "pill",
            width: 250,
          }
        );
      }
    };
  }, [user]);

  // ✅ Fetch projects and tags/departments only after login
  useEffect(() => {
    if (!user) return;

    fetch(`${API_URL}/projects/`)
      .then(res => res.json())
      .then(data => {
        const formatted = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          abstract: item.abstract,
          techStack: item.domain ? [item.domain] : [],
          tags: item.tags ? item.tags.split(',').map((tag: string) => tag.trim()) : [],
          thumbnail: item.cover_poster ? item.cover_poster : 'https://placehold.co/500x300?text=No+Cover',
          images: [
            item.cover_poster ? item.cover_poster : 'https://placehold.co/800x500?text=No+Cover',
            item.result ? item.result : 'https://placehold.co/800x500?text=No+Result',
            item.methodology ? item.methodology : 'https://placehold.co/800x500?text=No+Methodology'
          ],
          demoUrl: item.drive_link || '#',
          likes: item.aggr_upvote_count || 0,
          comments: item.agggr_comment_count || 0,
          department: item.department || 'General',
          team: item.team_details || '',
          mentor: item.mentor_name || '',
          isSoftware: item.is_software === 'true',
          startupPotential: item.startup_potential || '',
          uploadedBy: item.user_name || '',
          pdfPoster: item.pdf_poster
            ? `${API_URL}/uploads/${item.pdf_poster}`
            : null
        })).sort((a: any, b: any) => b.id - a.id);

        const allTags = new Set<string>();
        const allDepartments = new Set<string>();
        data.forEach((item: any) => {
          item.tags && item.tags.split(',').forEach((tag: string) => allTags.add(tag.trim()));
          item.department && allDepartments.add(item.department);
        });
        setProjects(formatted);
        setTags([...allTags]);
        setDepartments([...allDepartments]);
      })
      .catch(err => console.error('Failed to fetch projects:', err));
  }, [user]);

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => {
      const newTags = new Set(prev);
      newTags.has(tag) ? newTags.delete(tag) : newTags.add(tag);
      return newTags;
    });
  };

  const handleGoogleResponse = async (response: any) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_AUTH_SERVER_URL}/auth/google`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // VERY IMPORTANT for cookies
          body: JSON.stringify({
            token: response.credential,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        console.error("Auth failed:", data);
        return;
      }

      console.log("✅ Logged in:", data.user);

      // set user in frontend
      setUser(data.user);
    } catch (err) {
      console.error("Google login error:", err);
    }
  };


  const handleDepartmentToggle = (department: string) => {
    setSelectedDepartments(prev => {
      const newDepartments = new Set(prev);
      newDepartments.has(department)
        ? newDepartments.delete(department)
        : newDepartments.add(department);
      return newDepartments;
    });
  };

  const filteredProjects = projects.filter(project => {
    const matchesTags = selectedTags.size === 0 || project.tags?.some(tag => selectedTags.has(tag));
    const matchesDepartment = selectedDepartments.size === 0 || selectedDepartments.has(project.department);
    return matchesTags && matchesDepartment;
  });
  // const shuffledProjects = shuffleArray(filteredProjects);
  // Use filteredProjects directly to disable shuffling
  const shuffledProjects = filteredProjects;

  if (!user) {
    const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

    return (
      <div
        className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat relative"
        style={{ backgroundImage: `url(${bgImage})` }}
      >
        <div className="absolute inset-0 bg-black/50"></div>

        <div className="relative bg-white/10 backdrop-blur-lg rounded-xl shadow-lg p-6 max-w-2xl w-full text-center border border-white/30">
          <h1 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Welcome to Project Explorer
          </h1>

          {isDemoMode ? (
            <div className="mt-8">
              <RoleSwitcher onSelect={setUser} />
            </div>
          ) : (
            <>
              <p className="text-white mb-6">
                Login with your Google account to explore exciting student projects
              </p>
              <div className="flex justify-center">
                <div id="google-login-button" />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }


  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-emerald-50">
        <DemoBanner />
        <Navbar currentRoute="projects" user={user} setUser={setUser} onGoogleCredentialResponse={() => { }} />

        <Routes>
          <Route path="/myprojects" element={<MyProjects user={user} />} />
          <Route path="/upload" element={<Upload user={user} />} />
          <Route path="/" element={
            <main className="container mx-auto px-4 py-8">
              {/* Filter Toggle */}
              <div className="relative mb-8">
                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className="w-full bg-white rounded-xl shadow-lg p-4 flex items-center justify-between border"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 p-2 rounded-lg">
                      <Filter className="h-5 w-5 text-white" />
                    </div>
                    <span className="font-semibold text-gray-800">Filter Projects</span>
                    {(selectedTags.size > 0 || selectedDepartments.size > 0) && (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-sm">
                        {selectedTags.size + selectedDepartments.size} selected
                      </span>
                    )}
                  </div>
                  {isFilterOpen ? <ChevronUp /> : <ChevronDown />}
                </button>

                <div className={`absolute w-full bg-white rounded-xl shadow-xl mt-2 p-4 border transition-all duration-300 z-10 ${isFilterOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-800 mb-2">Departments</h3>
                      <div className="flex flex-wrap gap-2">
                        {departments.map(department => (
                          <button
                            key={department}
                            onClick={() => handleDepartmentToggle(department)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium ${selectedDepartments.has(department) ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md scale-105' : 'bg-gradient-to-r from-purple-50 to-indigo-50 text-gray-800 hover:from-purple-100 hover:to-indigo-100'}`}
                          >
                            {department}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-gray-800 mb-2">Tags</h3>
                      <div className="flex flex-wrap gap-2">
                        {tags.map(tag => (
                          <button
                            key={tag}
                            onClick={() => handleTagToggle(tag)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium ${selectedTags.has(tag) ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-md scale-105' : 'bg-gradient-to-r from-emerald-50 to-cyan-50 text-gray-800 hover:from-emerald-100 hover:to-cyan-100'}`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {shuffledProjects.map(project => (
                  <div key={project.id} className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl border">
                    <div onClick={() => setSelectedProject(project)} className="relative cursor-pointer h-48 overflow-hidden">
                      <img src={project.thumbnail} alt={project.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                      <div className="absolute top-4 right-4 bg-white/90 px-3 py-1 rounded-full text-sm">{project.department}</div>
                    </div>
                    <div className="p-4">
                      <h3 className="text-xl font-semibold">{project.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">{project.abstract}</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {project.tags?.map(tag => (
                          <span
                            key={tag}
                            className="px-3 py-1 text-xs font-medium rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 text-white shadow"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex space-x-4">
                          <div className="flex items-center space-x-1 text-gray-600">
                            <MessageCircle size={18} />
                            <span className="text-sm">{project.comments}</span>
                          </div>

                          <div className="flex items-center space-x-1 text-gray-600">
                            <ThumbsUp size={18} />
                            <span className="text-sm">{project.likes}</span>
                          </div>
                        </div>
                        <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-1 text-emerald-600 hover:text-emerald-800">
                          <PlayCircle size={18} />
                          <span className="text-sm">Demo</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </main>
          } />
        </Routes>

        {selectedProject && (
          <ProjectModal user={user} project={selectedProject} onClose={() => setSelectedProject(null)} />
        )}
      </div>
    </Router>
  );
}

export default App;
