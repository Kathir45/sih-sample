import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, query, where, addDoc, serverTimestamp, updateDoc, deleteDoc, onSnapshot, increment, limit, orderBy } from 'firebase/firestore';
// Note: jsPDF, html2canvas, and Tone.js are loaded dynamically in the main App component.

// --- 1. FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyASa33F15V1DrHPLpze3-BN_-tkWrhiac8",
  authDomain: "noooo-450bb.firebaseapp.com",
  projectId: "noooo-450bb",
  storageBucket: "noooo-450bb.firebasestorage.app",
  messagingSenderId: "420481001877",
  appId: "1:420481001877:web:4003ac3eb0b4433ad22e9c"
};

let app;
let auth;
let db;
try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
} catch (error)
{
    console.error("Firebase initialization error:", error);
}

// --- 2. INDIVIDUAL PAGE COMPONENTS ---

// --- Landing Page ---
const LandingPage = ({ navigate }) => (
    <div className="bg-gray-50 text-gray-800 font-sans">
      <nav className="bg-white shadow-md fixed w-full z-10 top-0">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <a onClick={() => navigate('landing')} href="#" className="text-2xl font-bold text-indigo-600">MindWell</a>
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('auth')} className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700">Login / Sign Up</button>
          </div>
        </div>
      </nav>
      <header className="bg-indigo-100 pt-24 pb-16 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Your Mental Wellness Journey Starts Here</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">A safe and confidential space for college students.</p>
        <button onClick={() => navigate('auth')} className="bg-indigo-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-indigo-700 text-lg">Get Started Now</button>
      </header>
       <footer id="contact" className="bg-gray-800 text-white py-12">
        <div className="container mx-auto px-6 text-center">
            <p>&copy; 2024 Your College. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
);

// --- Authentication Page ---
const AuthPage = ({ navigate, onLoginSuccess }) => {
    const [isLoginView, setIsLoginView] = useState(true);
    const [userType, setUserType] = useState('student'); // 'student' or 'counselor'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [specialty, setSpecialty] = useState('');
    const [qualifications, setQualifications] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSignUp = async () => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const userData = {
            uid: userCredential.user.uid,
            fullName: fullName,
            email: userCredential.user.email,
            createdAt: new Date().toISOString(),
            role: userType,
            wellnessStreak: 0,
            lastCheckinDate: null
        };
        if (userType === 'counselor') {
            userData.specialty = specialty;
            userData.qualifications = qualifications;
            userData.status = 'inactive'; // Counselors are inactive by default
        }
        await setDoc(doc(db, "users", userCredential.user.uid), userData);
        alert('Sign up successful! Please log in.');
        setIsLoginView(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (isLoginView) {
                await signInWithEmailAndPassword(auth, email, password);
                onLoginSuccess();
            } else {
                await handleSignUp();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center py-12">
            <div className="text-center mb-8">
                <a onClick={() => navigate('landing')} href="#" className="text-3xl font-bold text-indigo-600">MindWell</a>
            </div>
            <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-center mb-6">{isLoginView ? 'Login' : 'Create Account'}</h2>
                
                {!isLoginView && (
                    <div className="mb-4 flex justify-center border border-gray-300 rounded-lg p-1">
                        <button onClick={() => setUserType('student')} className={`w-1/2 py-2 rounded-md ${userType === 'student' ? 'bg-indigo-600 text-white' : ''}`}>I'm a Student</button>
                        <button onClick={() => setUserType('counselor')} className={`w-1/2 py-2 rounded-md ${userType === 'counselor' ? 'bg-indigo-600 text-white' : ''}`}>I'm a Counselor</button>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    {!isLoginView && (
                         <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fullName">Full Name</label>
                            <input id="fullName" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3" required />
                        </div>
                    )}
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">Email</label>
                        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3" required />
                    </div>
                    <div className="mb-6">
                        <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">Password</label>
                        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3" required />
                    </div>
                    
                    {!isLoginView && userType === 'counselor' && (
                        <>
                            <div className="mb-4">
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="specialty">Specialty (e.g., Stress & Anxiety)</label>
                                <input id="specialty" type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3" required />
                            </div>
                             <div className="mb-4">
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="qualifications">Qualifications (e.g., MA in Psychology)</label>
                                <input id="qualifications" type="text" value={qualifications} onChange={(e) => setQualifications(e.target.value)} className="shadow appearance-none border rounded w-full py-2 px-3" required />
                            </div>
                        </>
                    )}

                    {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
                    <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded w-full disabled:bg-indigo-300">
                        {loading ? 'Processing...' : (isLoginView ? 'Login' : 'Sign Up')}
                    </button>
                </form>
                <p className="text-center text-sm mt-6">
                    {isLoginView ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={() => setIsLoginView(!isLoginView)} className="font-bold text-indigo-600 ml-2">
                        {isLoginView ? 'Sign Up' : 'Login'}
                    </button>
                </p>
            </div>
        </div>
    );
};

// --- Student Dashboard Page ---
const DashboardPage = ({ navigate, userData, handleLogout }) => (
    <div className="min-h-screen bg-gray-100 font-sans">
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-indigo-600">MindWell Dashboard</h1>
          <div className="flex items-center space-x-4">
            <div className="text-right">
                <div className="font-bold text-yellow-500">Wellness Streak</div>
                <div className="text-sm text-gray-600">{userData?.wellnessStreak || 0} days</div>
            </div>
            <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600">Logout</button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Welcome, {userData?.fullName || 'Student'}!</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">Wellness Check-in</h3>
                <p className="text-gray-600 mb-4">Take a quick assessment or log your mood.</p>
                <button onClick={() => navigate('wellnessCheckin')} className="font-semibold text-indigo-600 hover:underline">Start Check-in →</button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">AI-Guided First-Aid</h3>
                <p className="text-gray-600 mb-4">Talk or type to our friendly AI assistant.</p>
                <button onClick={() => navigate('chatbot')} className="font-semibold text-indigo-600 hover:underline">Start Chatting →</button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">Book an Appointment</h3>
                 <p className="text-gray-600 mb-4">Schedule a new session with a counselor.</p>
                <button onClick={() => navigate('booking')} className="font-semibold text-indigo-600 hover:underline">Find a Time →</button>
            </div>
             <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">My AI Conversations</h3>
                <p className="text-gray-600 mb-4">Review your past chats and reports.</p>
                <button onClick={() => navigate('history')} className="font-semibold text-indigo-600 hover:underline">View History →</button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">My Appointments</h3>
                <p className="text-gray-600 mb-4">View and manage your scheduled sessions.</p>
                <button onClick={() => navigate('studentAppointments')} className="font-semibold text-indigo-600 hover:underline">Manage Appointments →</button>
            </div>
             <div className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                <h3 className="text-xl font-bold mb-2 text-indigo-700">Resource Hub</h3>
                <p className="text-gray-600 mb-4">Find articles and tools for wellness.</p>
                <button onClick={() => navigate('resourceHub')} className="font-semibold text-indigo-600 hover:underline">Explore Resources →</button>
            </div>
        </div>
      </main>
    </div>
);

// --- Counselor Dashboard Page ---
const CounselorDashboardPage = ({ navigate, userData, handleLogout }) => {
    const [status, setStatus] = useState(userData?.status || 'inactive');
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [showReportModal, setShowReportModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [reportText, setReportText] = useState('');

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update time every minute
        return () => clearInterval(timer);
    }, []);

    useEffect(() => { setStatus(userData?.status || 'inactive');}, [userData]);
    
    useEffect(() => {
        if (!auth.currentUser) return;
        const q = query(collection(db, "appointments"), where("counselorId", "==", auth.currentUser.uid));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const appts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            appts.sort((a, b) => new Date(a.date) - new Date(b.date));
            setAppointments(appts);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleStatusChange = async (newStatus) => {
        setStatus(newStatus);
        const userRef = doc(db, "users", auth.currentUser.uid);
        await updateDoc(userRef, { status: newStatus });
    };

    const handleAppointmentStatus = async (appointmentId, newStatus) => {
        const appointmentRef = doc(db, "appointments", appointmentId);
        await updateDoc(appointmentRef, { status: newStatus });
    };

    const openReportModal = (appointment) => {
        setSelectedAppointment(appointment);
        setShowReportModal(true);
    };

    const handleSendReport = async () => {
        if (!reportText.trim()) {
            alert('Report cannot be empty.');
            return;
        }
        const appointmentRef = doc(db, "appointments", selectedAppointment.id);
        await updateDoc(appointmentRef, {
            report: reportText,
            reportSent: true,
        });
        setShowReportModal(false);
        setReportText('');
    };

    const formatDate = (dateString) => {
        const [year, month, day] = dateString.split('-');
        return new Date(year, month - 1, day).toLocaleDateString();
    };
    
    const getStatusBadge = (status) => {
        switch (status) {
            case 'booked': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">Booked</span>;
            case 'confirmed': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">Confirmed</span>;
            case 'declined': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-red-600 bg-red-200">Declined</span>;
            case 'finished': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-600 bg-gray-200">Finished</span>;
            default: return null;
        }
    };
    
    const canStartCall = (appt) => {
        const appointmentTime = new Date(`${appt.date}T${appt.time.replace(' AM', ':00').replace(' PM', ':00')}`).getTime();
        const twoMinutesBefore = appointmentTime - (2 * 60 * 1000);
        return currentTime.getTime() >= twoMinutesBefore && currentTime.getTime() <= appointmentTime;
    };

    return (
        <div className="min-h-screen bg-gray-100 font-sans">
          <header className="bg-white shadow-md">
            <div className="container mx-auto px-6 py-4 flex justify-between items-center">
              <h1 className="text-2xl font-bold text-indigo-600">Counselor Dashboard</h1>
              <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600">Logout</button>
            </div>
          </header>
          <main className="container mx-auto px-6 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-lg">
                    <h2 className="text-xl font-bold mb-2">{userData?.fullName}</h2>
                    <p className="text-gray-600">{userData?.specialty}</p>
                    <p className="text-sm text-gray-500 mb-6">{userData?.qualifications}</p>
                    <h3 className="font-bold mb-2">My Status</h3>
                    <div className="flex items-center space-x-2 p-2 rounded-lg" style={{backgroundColor: status === 'active' ? '#dcfce7' : '#fee2e2'}}>
                        <div className={`w-3 h-3 rounded-full ${status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <span className={`font-semibold ${status === 'active' ? 'text-green-800' : 'text-red-800'}`}>{status === 'active' ? 'Active' : 'Inactive'}</span>
                    </div>
                     <p className="text-xs text-gray-500 mt-2 mb-4">Active counselors appear in the student booking page.</p>
                     <div className="flex space-x-2">
                         <button onClick={() => handleStatusChange('active')} disabled={status === 'active'} className="flex-1 bg-green-500 text-white py-2 rounded-md disabled:bg-gray-400">Set Active</button>
                         <button onClick={() => handleStatusChange('inactive')} disabled={status === 'inactive'} className="flex-1 bg-red-500 text-white py-2 rounded-md disabled:bg-gray-400">Set Inactive</button>
                     </div>
                </div>
                <div className="md:col-span-2 bg-white p-6 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-bold mb-4">Appointments</h2>
                    {loading ? <p>Loading appointments...</p> : appointments.length > 0 ? (
                            <div className="space-y-4">
                                {appointments.map(appt => (
                                    <div key={appt.id} className="p-4 border rounded-lg">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p><strong>Student:</strong> {appt.studentName || appt.studentEmail}</p>
                                                <p><strong>Date:</strong> {formatDate(appt.date)} at {appt.time}</p>
                                            </div>
                                            {getStatusBadge(appt.status)}
                                        </div>
                                         {appt.status === 'booked' && (
                                            <div className="mt-3 flex justify-end space-x-2">
                                                <button onClick={() => handleAppointmentStatus(appt.id, 'confirmed')} className="bg-green-500 text-white px-3 py-1 text-sm rounded-md hover:bg-green-600">Accept</button>
                                                <button onClick={() => handleAppointmentStatus(appt.id, 'declined')} className="bg-red-500 text-white px-3 py-1 text-sm rounded-md hover:bg-red-600">Decline</button>
                                            </div>
                                        )}
                                        {appt.status === 'confirmed' && (
                                            <div className="mt-3 flex justify-end">
                                                <button onClick={() => navigate('videoCall', { appointmentId: appt.id })} disabled={!canStartCall(appt)} className="bg-indigo-600 text-white px-3 py-1 text-sm rounded-md hover:bg-indigo-700 disabled:bg-gray-400">Start Call</button>
                                            </div>
                                        )}
                                        {appt.status === 'finished' && (
                                             <div className="mt-3 flex justify-end">
                                                {appt.reportSent ? <span className="text-sm text-gray-500">Report Sent</span> : <button onClick={() => openReportModal(appt)} className="bg-blue-500 text-white px-3 py-1 text-sm rounded-md hover:bg-blue-600">Write Report</button> }
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : <p>You have no appointments.</p>}
                </div>
            </div>
          </main>
           {showReportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg">
                        <h2 className="text-xl font-bold mb-4">Send Report to Student</h2>
                        <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} className="w-full h-40 p-2 border rounded-md" placeholder="Write your summary and notes here..."></textarea>
                        <div className="mt-4 flex justify-end space-x-2">
                            <button onClick={() => setShowReportModal(false)} className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md">Cancel</button>
                            <button onClick={handleSendReport} className="bg-indigo-600 text-white px-4 py-2 rounded-md">Send Report</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


// --- Chatbot Page ---
const ChatbotPage = ({ navigate }) => {
    const [viewMode, setViewMode] = useState('speak');
    const [messages, setMessages] = useState([{ text: "Hello! Tap the microphone to talk or switch to chat.", sender: 'ai' }]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [voices, setVoices] = useState([]);
    const [selectedVoice, setSelectedVoice] = useState(null);
    const [conversationId, setConversationId] = useState(null);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [permissionError, setPermissionError] = useState('');
    const recognitionRef = useRef(null);
    const messagesEndRef = useRef(null);
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setPermissionError("Speech Recognition is not supported by this browser.");
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }
            setTranscript(interimTranscript);
            if (finalTranscript) {
                 handleSendMessage(null, finalTranscript);
            }
        };
        recognition.onend = () => { setIsListening(false); setTranscript(''); };
        recognition.onerror = (event) => {
             if (event.error === 'not-allowed') {
                setPermissionError("Microphone access was denied.");
             }
             setIsListening(false);
        };
        recognitionRef.current = recognition;
    }, []);
    const toggleListening = () => {
        setPermissionError('');
        if (isListening) {
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.start();
        }
        setIsListening(!isListening);
    };
    const getFriendlyVoiceName = (voice, index) => {
        const MALE_NAMES = ['Leo', 'Kai', 'Arjun', 'Rohan', 'David', 'Mark'];
        const FEMALE_NAMES = ['Zoe', 'Maya', 'Priya', 'Anjali', 'Zira', 'Eva'];
        const NEUTRAL_NAMES = ['Alex', 'Kai', 'Sam', 'Rio'];
        const TAMIL_FEMALE_NAMES = ['Anjali', 'Priya', 'Kavya'];
        const TAMIL_MALE_NAMES = ['Arjun', 'Rohan', 'Vikram'];

        const lowerCaseName = voice.name.toLowerCase();
        const lang = voice.lang.toLowerCase();

        if (lang.startsWith('ta-')) {
            if (lowerCaseName.includes('female')) return TAMIL_FEMALE_NAMES[index % TAMIL_FEMALE_NAMES.length];
            if (lowerCaseName.includes('male')) return TAMIL_MALE_NAMES[index % TAMIL_MALE_NAMES.length];
            return TAMIL_FEMALE_NAMES[index % TAMIL_FEMALE_NAMES.length];
        }
        if (lowerCaseName.includes('female') || lowerCaseName.includes('zira') || lowerCaseName.includes('eva')) {
            return FEMALE_NAMES[index % FEMALE_NAMES.length];
        }
        if (lowerCaseName.includes('male') || lowerCaseName.includes('david')) {
            return MALE_NAMES[index % MALE_NAMES.length];
        }
        return NEUTRAL_NAMES[index % NEUTRAL_NAMES.length];
    };
    useEffect(() => {
        const loadVoices = () => {
            const availableVoices = window.speechSynthesis.getVoices();
            if (availableVoices.length > 0) {
                setVoices(availableVoices);
                if (!selectedVoice) {
                    setSelectedVoice(availableVoices[0]);
                }
            }
        };
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }
        loadVoices();
    }, [selectedVoice]);
    const speak = (text) => {
        if (!selectedVoice || !text) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = selectedVoice;
        window.speechSynthesis.speak(utterance);
    };
    useEffect(() => {
        const createConversation = async () => {
            if (auth.currentUser && !conversationId) {
                const docRef = await addDoc(collection(db, "conversations"), {
                    userId: auth.currentUser.uid,
                    createdAt: serverTimestamp(),
                    messages: messages,
                    title: `Chat from ${new Date().toLocaleString()}`
                });
                setConversationId(docRef.id);
            }
        };
        createConversation();
    }, []);
    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    useEffect(scrollToBottom, [messages]);
    const getGeminiResponse = async (prompt) => {
        const systemPrompt = `You are MindWell, a friendly, empathetic AI assistant for college students. Provide supportive, non-clinical first-aid for mental health concerns. Do NOT provide medical advice. If the user's message indicates a serious issue, you MUST gently recommend they speak to a professional counselor.`;
        const apiKey = "AIzaSyAEW0X0jdef4lM_kQEHuoobk23dJAZ8G0A";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: systemPrompt }] } };
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error(`API request failed`);
            const result = await response.json();
            return result.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't process that.";
        } catch (error) {
            return "I'm having trouble connecting right now. Please try again.";
        }
    };
    const handleSendMessage = async (e, voiceInput = '') => {
        if (e) e.preventDefault();
        const userMessageText = voiceInput || inputValue.trim();
        if (!userMessageText) return;
        const newUserMessage = { text: userMessageText, sender: 'user' };
        const updatedMessages = [...messages, newUserMessage];
        setMessages(updatedMessages);
        setInputValue('');
        setIsLoading(true);
        const aiResponseText = await getGeminiResponse(newUserMessage.text);
        const newAiMessage = { text: aiResponseText, sender: 'ai' };
        const finalMessages = [...updatedMessages, newAiMessage];
        setMessages(finalMessages);
        setIsLoading(false);
        speak(aiResponseText);
        if (conversationId) {
            await setDoc(doc(db, "conversations", conversationId), { messages: finalMessages }, { merge: true });
        }
    };
    const renderChatView = () => (
         <div className="flex flex-col h-full">
            <main className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-lg px-4 py-2 rounded-2xl ${msg.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-white shadow-sm'}`}>{msg.text}</div>
                    </div>
                ))}
                {isLoading && <div className="flex justify-start"><div className="px-4 py-2 rounded-2xl bg-white shadow-sm">Typing...</div></div>}
                <div ref={messagesEndRef} />
            </main>
            <footer className="bg-white border-t p-4">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-4">
                    <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Type your message..." className="flex-1 w-full px-4 py-2 border rounded-full" disabled={isLoading} />
                    <button type="submit" disabled={isLoading || !inputValue} className="bg-indigo-600 text-white p-3 rounded-full hover:bg-indigo-700 disabled:bg-indigo-300">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                    </button>
                </form>
            </footer>
        </div>
    );
    const renderSpeakView = () => (
        <div className="flex flex-col h-full justify-between items-center text-center p-6 bg-indigo-50">
            <div><h2 className="text-2xl font-bold text-gray-800 mb-4">AI Voice Assistant</h2><p className="text-gray-600">{isListening ? "Listening..." : "Tap the microphone to start speaking."}</p></div>
            {permissionError && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg my-4 max-w-md" role="alert">{permissionError}</div>}
            <div className="flex-grow flex items-center justify-center">
                 <button onClick={toggleListening} disabled={!!permissionError} className={`w-40 h-40 rounded-full flex items-center justify-center transition-all duration-300 ${isListening ? 'bg-red-500 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-700'} disabled:bg-gray-400`}>
                    <svg className="w-20 h-20 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                </button>
            </div>
            <div className="h-20 w-full bg-white rounded-lg p-4 shadow-md"><p className="text-gray-700 italic">{transcript || "Your transcribed text will appear here..."}</p></div>
        </div>
    );
    return (
        <div className="flex flex-col h-screen bg-gray-100">
            <header className="bg-white shadow-md w-full z-10">
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center"><button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button><h1 className="text-xl font-bold text-gray-800 ml-4">AI First-Aid</h1></div>
                    <div className="flex items-center space-x-4">
                         <select id="voice-select" value={selectedVoice ? selectedVoice.name : ''} onChange={(e) => { const newVoice = voices.find(v => v.name === e.target.value); setSelectedVoice(newVoice);}} className="bg-gray-200 border-gray-300 text-sm rounded-lg p-1">
                            {voices.map((voice) => (<option key={voice.name} value={voice.name}>{`${getFriendlyVoiceName(voice, voices.indexOf(voice))} (${voice.lang})`}</option>))}
                        </select>
                        <button onClick={() => setViewMode(viewMode === 'chat' ? 'speak' : 'chat')} className="text-indigo-600 p-2 rounded-full hover:bg-gray-200">
                            {viewMode === 'chat' ? <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>}
                        </button>
                    </div>
                </div>
            </header>
            {viewMode === 'chat' ? renderChatView() : renderSpeakView()}
        </div>
    );
};

// --- Booking Page ---
const BookingPage = ({ navigate, userData }) => {
    const [user, setUser] = useState(null);
    const [counselors, setCounselors] = useState([]);
    const [step, setStep] = useState(1); // 1: Select Counselor, 2: Select Date/Time, 3: Confirm
    const [selectedCounselor, setSelectedCounselor] = useState(null);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [selectedTime, setSelectedTime] = useState('');
    const [bookedSlots, setBookedSlots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [confirmation, setConfirmation] = useState('');
    const [shareDetails, setShareDetails] = useState(true);

    const availableTimeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => setUser(currentUser));
        const fetchCounselors = async () => {
            const q = query(collection(db, "users"), where("role", "==", "counselor"), where("status", "==", "active"));
            const querySnapshot = await getDocs(q);
            const counselorList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCounselors(counselorList);
            setLoading(false);
        };
        fetchCounselors();
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!selectedCounselor || !selectedDate) return;
        const fetchBookedSlots = async () => {
            const dateStr = selectedDate.toISOString().split('T')[0];
            const q = query(collection(db, "appointments"), where("counselorId", "==", selectedCounselor.id), where("date", "==", dateStr));
            const querySnapshot = await getDocs(q);
            const slots = querySnapshot.docs.map(doc => doc.data().time);
            setBookedSlots(slots);
        };
        fetchBookedSlots();
    }, [selectedCounselor, selectedDate]);

    const handleCounselorSelect = (counselor) => {
        setSelectedCounselor(counselor);
        setStep(2);
    };

    const handleBookingConfirm = async () => {
        if (!user || !userData) { alert("You must be logged in."); return; }
        setLoading(true);
        try {
            const appointmentData = {
                studentId: user.uid,
                studentEmail: shareDetails ? userData.email : 'Anonymous Student',
                studentName: shareDetails ? userData.fullName : 'Anonymous Student',
                counselorId: selectedCounselor.id,
                counselorName: selectedCounselor.fullName,
                date: selectedDate.toISOString().split('T')[0],
                time: selectedTime,
                status: 'booked',
                title: `Session with ${selectedCounselor.fullName}`,
                createdAt: new Date().toISOString()
            };

            const appointmentId = `${user.uid}_${selectedCounselor.id}_${selectedDate.toISOString().split('T')[0]}_${selectedTime}`;
            await setDoc(doc(db, "appointments", appointmentId), appointmentData);
            setConfirmation(`Your appointment request has been sent to ${selectedCounselor.fullName} for ${selectedDate.toLocaleDateString()} at ${selectedTime}.`);
            setStep(4);
        } catch (error) {
            console.error("Error booking appointment: ", error);
            alert("Failed to book appointment.");
        }
        setLoading(false);
    };
    
    const renderCalendar = () => {
        const today = new Date();
        const dates = Array.from({ length: 14 }, (_, i) => {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            return date;
        });

        return (
            <div className="grid grid-cols-7 gap-2">
                {dates.map(date => {
                    const isSelected = date.toDateString() === selectedDate.toDateString();
                    return (
                        <button key={date.toISOString()} onClick={() => setSelectedDate(date)}
                            className={`p-2 text-center rounded-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-200 hover:bg-indigo-200'}`}>
                            <div className="text-xs">{date.toLocaleString('default', { weekday: 'short' })}</div>
                            <div>{date.getDate()}</div>
                        </button>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-100 font-sans">
            <header className="bg-white shadow-md">
                <div className="container mx-auto px-6 py-4 flex items-center">
                    <button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    <h1 className="text-xl font-bold text-gray-800 ml-4">Book an Appointment</h1>
                </div>
            </header>
            <main className="container mx-auto p-6">
                <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
                    {step === 1 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6 text-center">Step 1: Choose a Counselor</h2>
                            {loading ? <p>Loading counselors...</p> : counselors.length > 0 ? (
                                <div className="space-y-4">
                                {counselors.map(c => (
                                    <button key={c.id} onClick={() => handleCounselorSelect(c)} className="w-full text-left p-4 border rounded-lg hover:bg-indigo-50 flex justify-between items-center">
                                        <div><h3 className="font-bold">{c.fullName}</h3><p className="text-sm text-gray-600">{c.specialty}</p></div>
                                        <span>→</span>
                                    </button>
                                ))}
                                </div>
                            ) : <p>No counselors are available at this time. Please check back later.</p>}
                        </div>
                    )}
                    {step === 2 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-2">Step 2: Select Date & Time</h2>
                            <p className="mb-6">With <span className="font-semibold">{selectedCounselor.fullName}</span></p>
                            <h3 className="font-bold mb-4">Select a Date</h3>
                            {renderCalendar()}
                            <h3 className="font-bold mt-6 mb-4">Select a Time for {selectedDate.toLocaleDateString()}</h3>
                            <div className="grid grid-cols-3 gap-4">
                                {availableTimeSlots.map(time => {
                                    const isBooked = bookedSlots.includes(time);
                                    return (
                                        <button key={time} onClick={() => !isBooked && setSelectedTime(time)} disabled={isBooked}
                                            className={`p-3 rounded-lg text-center ${isBooked ? 'bg-gray-300 cursor-not-allowed' : selectedTime === time ? 'bg-indigo-600 text-white' : 'bg-gray-200 hover:bg-indigo-200'}`}>
                                            {time}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex justify-between mt-8">
                                <button onClick={() => setStep(1)} className="bg-gray-300 text-gray-800 px-6 py-2 rounded-lg">Back</button>
                                <button onClick={() => setStep(3)} disabled={!selectedTime} className="bg-indigo-600 text-white px-6 py-2 rounded-lg disabled:bg-indigo-300">Next</button>
                            </div>
                        </div>
                    )}
                    {step === 3 && (
                        <div>
                            <h2 className="text-2xl font-bold mb-6 text-center">Step 3: Confirm Your Booking</h2>
                            <div className="bg-indigo-50 p-6 rounded-lg">
                                <p><strong>Counselor:</strong> {selectedCounselor.fullName}</p>
                                <p><strong>Date:</strong> {selectedDate.toLocaleDateString()}</p>
                                <p><strong>Time:</strong> {selectedTime}</p>
                            </div>
                             <div className="mt-6 flex items-start">
                                <div className="flex items-center h-5">
                                    <input 
                                        id="shareDetails"
                                        type="checkbox"
                                        checked={shareDetails}
                                        onChange={(e) => setShareDetails(e.target.checked)}
                                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                    />
                                </div>
                                <div className="ml-3 text-sm">
                                    <label htmlFor="shareDetails" className="font-medium text-gray-700">Share my details with the counselor</label>
                                    <p className="text-gray-500">Allow the counselor to see your name and email to prepare for the session.</p>
                                </div>
                            </div>
                            <div className="flex justify-between mt-8">
                                <button onClick={() => setStep(2)} className="bg-gray-300 text-gray-800 px-6 py-2 rounded-lg">Back</button>
                                <button onClick={handleBookingConfirm} disabled={loading} className="bg-green-600 text-white px-6 py-2 rounded-lg disabled:bg-green-300">
                                    {loading ? 'Booking...' : 'Confirm Appointment'}
                                </button>
                            </div>
                        </div>
                    )}
                    {step === 4 && (
                        <div className="text-center">
                            <h2 className="text-2xl font-bold mb-4 text-green-600">Request Sent!</h2>
                            <p className="text-gray-700">{confirmation}</p>
                            <a href="#" onClick={(e) => { e.preventDefault(); navigate('dashboard'); }} className="mt-8 inline-block bg-indigo-600 text-white px-6 py-2 rounded-lg">Back to Dashboard</a>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};


// --- Conversation History Page ---
const ConversationHistoryPage = ({ navigate }) => {
    const [conversations, setConversations] = useState([]);
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(false);
    const [editingConvo, setEditingConvo] = useState(null);
    const reportRef = useRef(null);

    const fetchConversations = async () => {
        setLoading(true);
        if (auth.currentUser) {
            const q = query(collection(db, "conversations"), where("userId", "==", auth.currentUser.uid));
            const querySnapshot = await getDocs(q);
            let convos = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            convos.sort((a, b) => (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0));
            setConversations(convos);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchConversations();
    }, []);

    const getGeminiSummary = async (transcript) => {
        const chatLog = transcript.map(msg => `${msg.sender === 'user' ? 'Student' : 'AI'}: ${msg.text}`).join('\n');
        const systemPrompt = `You are a helpful assistant. Summarize the following conversation between a student and an AI mental health assistant. Provide a brief, non-clinical overview of the main topics discussed. Do not give advice or analysis.`;
        const prompt = `Please summarize this conversation:\n\n${chatLog}`;
        
        const apiKey = "AIzaSyAEW0X0jdef4lM_kQEHuoobk23dJAZ8G0A";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: systemPrompt }] } };
        
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error(`API request failed`);
            const result = await response.json();
            return result.candidates?.[0]?.content?.parts?.[0]?.text || "Could not generate summary.";
        } catch (error) {
            console.error("Summary generation failed:", error);
            return "Could not generate summary due to a connection error.";
        }
    };

    const handleGenerateReport = async (conversation) => {
        setReportLoading(true);
        const summary = await getGeminiSummary(conversation.messages);
        setReportData({
            summary: summary,
            transcript: conversation.messages,
            date: conversation.createdAt?.toDate().toLocaleString(),
            title: conversation.title || `Chat from ${conversation.createdAt?.toDate().toLocaleString()}`
        });
        setReportLoading(false);
    };

    const handleDelete = async (convoId) => {
        if (window.confirm("Are you sure you want to delete this conversation forever?")) {
            try {
                await deleteDoc(doc(db, "conversations", convoId));
                fetchConversations(); // Re-fetch the list from Firestore
            } catch (error) {
                console.error("Error deleting conversation: ", error);
                alert("Could not delete the conversation. Please try again.");
            }
        }
    };

    const handleRename = async (e) => {
        e.preventDefault();
        if (!editingConvo || !editingConvo.title.trim()) return;
        try {
            const convoRef = doc(db, "conversations", editingConvo.id);
            await updateDoc(convoRef, { title: editingConvo.title.trim() });
            setEditingConvo(null);
            fetchConversations();
        } catch (error) {
            console.error("Error renaming conversation: ", error);
            alert("Could not rename the conversation. Please try again.");
        }
    };

    const handleDownloadPdf = () => {
        if (typeof window.jspdf === 'undefined' || typeof window.html2canvas === 'undefined') {
            alert("PDF libraries are still loading. Please try again in a moment.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'pt', 'a4');
        const margin = 40;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const contentWidth = pageWidth - margin * 2;
        let y = margin;

        pdf.setFontSize(18).text(reportData.title, margin, y);
        y += 25;
        pdf.setFontSize(10).setTextColor(100).text(`Conversation from: ${reportData.date}`, margin, y);
        y += 30;

        pdf.setFontSize(14).setTextColor(0).text('Summary', margin, y);
        y += 15;
        pdf.setDrawColor(200).line(margin, y, pageWidth - margin, y);
        y += 15;
        
        const summaryLines = pdf.setFontSize(11).splitTextToSize(reportData.summary, contentWidth);
        pdf.text(summaryLines, margin, y);
        y += summaryLines.length * 12 + 20;

        pdf.setFontSize(14).text('Full Transcript', margin, y);
        y += 15;
        pdf.setDrawColor(200).line(margin, y, pageWidth - margin, y);
        y += 15;

        pdf.setFontSize(10);
        reportData.transcript.forEach(msg => {
            if (y > pageHeight - margin) {
                pdf.addPage();
                y = margin;
            }
            const prefix = msg.sender === 'user' ? 'You: ' : 'AI: ';
            const lines = pdf.splitTextToSize(prefix + msg.text, contentWidth);
            pdf.text(lines, margin, y);
            y += lines.length * 12 + 10;
        });

        pdf.save(`MindWell_Report_${reportData.date.replace(/[\/:]/g, '-')}.pdf`);
    };

    if (loading) return <div className="p-8 text-center">Loading history...</div>;

    if (reportData) {
        return (
             <div className="min-h-screen bg-gray-100">
                <header className="bg-white shadow-md">
                    <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                        <button onClick={() => setReportData(null)} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                        <h1 className="text-xl font-bold text-gray-800 ml-4">Chat Report</h1>
                        <button onClick={handleDownloadPdf} className="bg-green-500 text-white px-3 py-1 rounded-md text-sm hover:bg-green-600">Download PDF</button>
                    </div>
                </header>
                <main className="container mx-auto p-6">
                    <div ref={reportRef} className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
                        <h2 className="text-2xl font-bold mb-2">{reportData.title}</h2>
                        <p className="text-sm text-gray-500 mb-6">Conversation from: {reportData.date}</p>
                        <h3 className="text-lg font-semibold mb-2 border-b pb-2">Summary</h3>
                        <p className="bg-indigo-50 p-4 rounded-lg mb-6 text-gray-700">{reportData.summary}</p>
                        <h3 className="text-lg font-semibold mb-4 border-b pb-2">Full Transcript</h3>
                        <div className="bg-gray-100 p-4 rounded-lg shadow-inner space-y-4 max-h-96 overflow-y-auto">
                            {reportData.transcript.map((msg, index) => (
                                 <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-lg px-4 py-2 rounded-2xl ${msg.sender === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}>{msg.text}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </main>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-white shadow-md">
                <div className="container mx-auto px-6 py-4 flex items-center">
                    <button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    <h1 className="text-xl font-bold text-gray-800 ml-4">Conversation History</h1>
                </div>
            </header>
            <main className="container mx-auto p-6">
                <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
                    {reportLoading && <p>Generating report...</p>}
                    {!reportLoading && conversations.length === 0 && <p>You have no saved conversations.</p>}
                    {!reportLoading && (
                        <div className="space-y-4">
                            {conversations.map(convo => (
                                <div key={convo.id} className="w-full p-4 border rounded-lg">
                                    {editingConvo?.id === convo.id ? (
                                        <form onSubmit={handleRename} className="flex items-center space-x-2">
                                            <input 
                                                type="text" 
                                                value={editingConvo.title} 
                                                onChange={(e) => setEditingConvo({...editingConvo, title: e.target.value})}
                                                className="border px-2 py-1 rounded-md flex-grow"
                                            />
                                            <button type="submit" className="bg-green-500 text-white p-2 rounded-md">Save</button>
                                            <button type="button" onClick={() => setEditingConvo(null)} className="bg-gray-400 text-white p-2 rounded-md">Cancel</button>
                                        </form>
                                    ) : (
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-semibold">{convo.title || `Chat from: ${convo.createdAt?.toDate().toLocaleString()}`}</p>
                                                <p className="text-sm text-gray-500 truncate">{convo.messages[1]?.text || '...'}</p>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <button onClick={() => handleGenerateReport(convo)} className="text-indigo-600 p-2 hover:bg-gray-200 rounded-full">View</button>
                                                <button onClick={() => setEditingConvo({id: convo.id, title: convo.title || ''})} className="text-blue-600 p-2 hover:bg-gray-200 rounded-full">Rename</button>
                                                <button onClick={() => handleDelete(convo.id)} className="text-red-600 p-2 hover:bg-gray-200 rounded-full">Delete</button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}

// --- Student Appointments Page ---
const StudentAppointmentsPage = ({ navigate }) => {
    const [upcomingAppointments, setUpcomingAppointments] = useState([]);
    const [pastAppointments, setPastAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingAppt, setEditingAppt] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [feedbackText, setFeedbackText] = useState('');
    const [rating, setRating] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update time every minute
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!auth.currentUser) { setLoading(false); return; }
        const q = query(collection(db, "appointments"), where("studentId", "==", auth.currentUser.uid));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const allAppts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const upcoming = [], past = [];

            allAppts.forEach(appt => {
                const apptDate = new Date(appt.date);
                const userTimezoneOffset = apptDate.getTimezoneOffset() * 60000;
                const correctedApptDate = new Date(apptDate.getTime() + userTimezoneOffset);
                if (correctedApptDate >= today) upcoming.push(appt);
                else past.push(appt);
            });

            upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));
            past.sort((a, b) => new Date(b.date) - new Date(a.date));
            setUpcomingAppointments(upcoming);
            setPastAppointments(past);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleDelete = async (apptId) => {
        if (window.confirm("Are you sure you want to delete this appointment record?")) {
            await deleteDoc(doc(db, "appointments", apptId));
        }
    };
    
    const handleRename = async (e) => {
        e.preventDefault();
        if (!editingAppt || !editingAppt.title.trim()) return;
        const apptRef = doc(db, "appointments", editingAppt.id);
        await updateDoc(apptRef, { title: editingAppt.title.trim() });
        setEditingAppt(null);
    };

    const handleDownloadPdf = (appt) => {
        if (typeof window.jspdf === 'undefined') { alert("PDF library not loaded yet."); return; }
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();
        pdf.setFontSize(18);
        pdf.text("Appointment Summary", 20, 20);
        pdf.setFontSize(12);
        pdf.text(`Title: ${appt.title || 'Session'}`, 20, 40);
        pdf.text(`Counselor: ${appt.counselorName}`, 20, 50);
        pdf.text(`Date: ${new Date(appt.date).toLocaleDateString()}`, 20, 60);
        pdf.text(`Time: ${appt.time}`, 20, 70);
        pdf.text(`Status: ${appt.status}`, 20, 80);
        if(appt.report) {
            pdf.text("Counselor Report:", 20, 100);
            const reportLines = pdf.splitTextToSize(appt.report, 170);
            pdf.text(reportLines, 20, 110);
        }
        pdf.save(`MindWell_Appointment_${appt.date}.pdf`);
    };
    
    const openFeedbackModal = (appointment) => {
        setSelectedAppointment(appointment);
        setShowFeedbackModal(true);
    };

    const handleSendFeedback = async () => {
        if (rating === 0) { alert('Please select a rating.'); return; }
        const appointmentRef = doc(db, "appointments", selectedAppointment.id);
        await updateDoc(appointmentRef, {
            feedback: { rating, comment: feedbackText },
            feedbackSent: true,
        });
        setShowFeedbackModal(false);
        setFeedbackText('');
        setRating(0);
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'booked': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">Pending</span>;
            case 'confirmed': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">Confirmed</span>;
            case 'declined': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-red-600 bg-red-200">Declined</span>;
            case 'finished': return <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-gray-600 bg-gray-200">Finished</span>;
            default: return null;
        }
    };
    
     const canJoinCall = (appt) => {
        const appointmentTime = new Date(`${appt.date}T${appt.time.replace(' AM', ':00').replace(' PM', ':00')}`).getTime();
        const twoMinutesBefore = appointmentTime - (2 * 60 * 1000);
        return currentTime.getTime() >= twoMinutesBefore && currentTime.getTime() <= appointmentTime;
    };


    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-white shadow-md">
                <div className="container mx-auto px-6 py-4 flex items-center">
                    <button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    <h1 className="text-xl font-bold text-gray-800 ml-4">My Appointments</h1>
                </div>
            </header>
            <main className="container mx-auto p-6">
                <div className="max-w-3xl mx-auto space-y-8">
                    {/* Upcoming Appointments */}
                    <div className="bg-white p-6 rounded-lg shadow-lg">
                        <h2 className="text-2xl font-bold mb-4">Upcoming Appointments</h2>
                        {loading ? <p>Loading...</p> : upcomingAppointments.length > 0 ? (
                            <div className="space-y-4">
                                {upcomingAppointments.map(appt => (
                                    <div key={appt.id} className="p-4 border rounded-lg flex justify-between items-center">
                                        <div>
                                            <p className="font-bold">{appt.title}</p>
                                            <p className="text-sm text-gray-600">{`With ${appt.counselorName} on ${new Date(appt.date).toLocaleDateString()} at ${appt.time}`}</p>
                                        </div>
                                        <div className="flex items-center space-x-4">
                                            {getStatusBadge(appt.status)}
                                            {appt.status === 'confirmed' && (
                                                <button onClick={() => navigate('videoCall', { appointmentId: appt.id })} disabled={!canJoinCall(appt)} className="bg-indigo-600 text-white px-3 py-1 text-sm rounded-md hover:bg-indigo-700 disabled:bg-gray-400">Join Call</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p>You have no upcoming appointments.</p>}
                    </div>

                    {/* Past Appointments */}
                    <div className="bg-white p-6 rounded-lg shadow-lg">
                        <h2 className="text-2xl font-bold mb-4">Past Appointments</h2>
                        {loading ? <p>Loading...</p> : pastAppointments.length > 0 ? (
                            <div className="space-y-4">
                                {pastAppointments.map(appt => (
                                     <div key={appt.id} className="w-full p-4 border rounded-lg">
                                        {editingAppt?.id === appt.id ? (
                                            <form onSubmit={handleRename} className="flex items-center space-x-2">
                                                <input type="text" value={editingAppt.title} onChange={(e) => setEditingAppt({...editingAppt, title: e.target.value})} className="border px-2 py-1 rounded-md flex-grow" />
                                                <button type="submit" className="bg-green-500 text-white p-2 rounded-md">Save</button>
                                                <button type="button" onClick={() => setEditingAppt(null)} className="bg-gray-400 text-white p-2 rounded-md">Cancel</button>
                                            </form>
                                        ) : (
                                             <div className="flex flex-col">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <p className="font-semibold">{appt.title}</p>
                                                        <p className="text-sm text-gray-500">{`With ${appt.counselorName} on ${new Date(appt.date).toLocaleDateString()}`}</p>
                                                    </div>
                                                    <div className="flex items-center space-x-2">
                                                        <button onClick={() => handleDownloadPdf(appt)} className="text-indigo-600 p-2 hover:bg-gray-200 rounded-full">Report</button>
                                                        <button onClick={() => setEditingAppt({id: appt.id, title: appt.title || ''})} className="text-blue-600 p-2 hover:bg-gray-200 rounded-full">Rename</button>
                                                        <button onClick={() => handleDelete(appt.id)} className="text-red-600 p-2 hover:bg-gray-200 rounded-full">Delete</button>
                                                    </div>
                                                </div>
                                                {appt.status === 'finished' && appt.reportSent && !appt.feedbackSent && (
                                                     <div className="mt-3 flex justify-end">
                                                        <button onClick={() => openFeedbackModal(appt)} className="bg-yellow-500 text-white px-3 py-1 text-sm rounded-md hover:bg-yellow-600">Leave Feedback</button>
                                                    </div>
                                                )}
                                             </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : <p>You have no past appointments.</p>}
                    </div>
                </div>
            </main>
             {showFeedbackModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg">
                        <h2 className="text-xl font-bold mb-4">Leave Feedback</h2>
                        <div className="mb-4">
                            <label className="block text-gray-700 font-bold mb-2">Rating</label>
                            <div className="flex space-x-1">
                                {[1, 2, 3, 4, 5].map(star => (
                                    <button key={star} onClick={() => setRating(star)} className={`text-3xl ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}>★</button>
                                ))}
                            </div>
                        </div>
                        <textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} className="w-full h-32 p-2 border rounded-md" placeholder="Share your experience (optional)..."></textarea>
                        <div className="mt-4 flex justify-end space-x-2">
                            <button onClick={() => setShowFeedbackModal(false)} className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md">Cancel</button>
                            <button onClick={handleSendFeedback} className="bg-indigo-600 text-white px-4 py-2 rounded-md">Submit Feedback</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Video Call Page ---
const VideoCallPage = ({ navigate, appointmentId, userData }) => {
    const jitsiContainerRef = useRef(null);
    const jitsiApiRef = useRef(null);

    const handleClose = async () => {
        if (jitsiApiRef.current) {
            jitsiApiRef.current.dispose();
        }
        
        // Mark appointment as finished
        const appointmentRef = doc(db, "appointments", appointmentId);
        await updateDoc(appointmentRef, { status: 'finished' });

        if (userData.role === 'counselor') {
            navigate('counselorDashboard');
        } else {
            navigate('studentAppointments');
        }
    };

    useEffect(() => {
        if (window.JitsiMeetExternalAPI) {
            const domain = 'meet.jit.si';
            const options = {
                roomName: `mindwell-session-${appointmentId}`,
                width: '100%',
                height: '100%',
                parentNode: jitsiContainerRef.current,
                configOverwrite: { prejoinPageEnabled: false },
                interfaceConfigOverwrite: { TOOLBAR_BUTTONS: [ 'microphone', 'camera', 'hangup', 'fullscreen', 'chat', 'tileview' ], },
            };
            jitsiApiRef.current = new window.JitsiMeetExternalAPI(domain, options);
            jitsiApiRef.current.addEventListener('videoConferenceLeft', handleClose);
        } else {
            alert('Jitsi API not loaded');
        }

        return () => {
            if (jitsiApiRef.current) {
                jitsiApiRef.current.dispose();
            }
        };
    }, [appointmentId]);

    return (
        <div className="w-screen h-screen bg-gray-900 flex flex-col">
            <header className="bg-gray-800 text-white p-4 flex justify-between items-center">
                <h1 className="text-xl font-bold">MindWell Session</h1>
                <button onClick={handleClose} className="bg-red-500 px-4 py-2 rounded-md hover:bg-red-600">Leave Call</button>
            </header>
            <main ref={jitsiContainerRef} className="flex-grow"></main>
        </div>
    );
};

// --- Wellness Check-in Page ---
const WellnessCheckinPage = ({ navigate, userData }) => {
    const [view, setView] = useState('main'); // 'main', 'gad7', 'results'
    const [answers, setAnswers] = useState({});
    const [score, setScore] = useState(null);
    const [journalText, setJournalText] = useState('');
    const [selectedMood, setSelectedMood] = useState('');
    const [assessmentQuestions, setAssessmentQuestions] = useState([]);
    const [questionsLoading, setQuestionsLoading] = useState(false);
    const [journalEntries, setJournalEntries] = useState([]);


    useEffect(() => {
        const fetchJournals = async () => {
             if (auth.currentUser) {
                const q = query(
                    collection(db, "journals"), 
                    where("userId", "==", auth.currentUser.uid), 
                    orderBy("createdAt", "desc"),
                    limit(5)
                );
                const querySnapshot = await getDocs(q);
                setJournalEntries(querySnapshot.docs.map(doc => ({id: doc.id, ...doc.data()})));
             }
        };
        fetchJournals();
    }, []);

    const getAIPersonalizedQuestions = async () => {
        setQuestionsLoading(true);
        const systemPrompt = `You are an AI assistant creating a mental wellness questionnaire for a college student. Generate exactly 7 questions, formatted as a JSON array of strings. The questions should be similar in style and clinical intent to the GAD-7 anxiety screening tool, but phrased in a more conversational, encouraging, and less clinical tone. Focus on common student stressors like academic pressure, social situations, and future uncertainty.`;
        const prompt = `Generate 7 wellness questions for a college student.`;
        const apiKey = "AIzaSyAEW0X0jdef4lM_kQEHuoobk23dJAZ8G0A";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: systemPrompt }] } };
        
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            const result = await response.json();
            const textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
            // Clean the response to be valid JSON
            const jsonString = textResponse.replace(/```json|```/g, '').trim();
            const questions = JSON.parse(jsonString);
            setAssessmentQuestions(questions);
        } catch (error) {
            console.error("Failed to generate AI questions, using fallback:", error);
            setAssessmentQuestions([ // Fallback questions
                "Feeling nervous, anxious, or on edge about your studies or social life?",
                "Finding it hard to stop or control worrying?",
                "Worrying too much about different things at once?",
                "Having trouble relaxing, even when you have free time?",
                "Feeling so restless that it's hard to sit still and focus?",
                "Becoming easily annoyed or irritable with friends, family, or classmates?",
                "Feeling a sense of dread, as if something challenging might happen?"
            ]);
        } finally {
            setQuestionsLoading(false);
        }
    };


    const handleStartAssessment = () => {
        getAIPersonalizedQuestions();
        setView('gad7');
    };

    const handleAnswerChange = (index, value) => {
        setAnswers({ ...answers, [index]: value });
    };

    const updateWellnessStreak = async () => {
        const userRef = doc(db, "users", auth.currentUser.uid);
        const userDoc = await getDoc(userRef);
        const userData = userDoc.data();

        const today = new Date().toISOString().split('T')[0];
        const lastCheckin = userData.lastCheckinDate;

        if (lastCheckin === today) {
            return; // Already checked in today
        }
        
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (lastCheckin === yesterdayStr) {
            // It's a consecutive day
            await updateDoc(userRef, { wellnessStreak: increment(1), lastCheckinDate: today });
        } else {
            // Streak is broken
            await updateDoc(userRef, { wellnessStreak: 1, lastCheckinDate: today });
        }
    };
    
    const calculateScore = () => {
        const totalScore = Object.values(answers).reduce((sum, val) => sum + parseInt(val), 0);
        setScore(totalScore);
        updateWellnessStreak();
        addDoc(collection(db, "assessments"), {
            userId: auth.currentUser.uid,
            score: totalScore,
            type: 'GAD-7-Personalized',
            createdAt: serverTimestamp(),
        });
        updateDoc(doc(db, "users", auth.currentUser.uid), { lastAssessmentScore: totalScore });
        setView('results');
    };

    const getSentiment = async (text) => {
        const systemPrompt = `Analyze the sentiment of this journal entry. Respond with only one word: Positive, Neutral, or Negative.`;
        const prompt = `Entry: "${text}"`;
        const apiKey = "AIzaSyAEW0X0jdef4lM_kQEHuoobk23dJAZ8G0A";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: systemPrompt }] } };
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            const result = await response.json();
            return result.candidates?.[0]?.content?.parts?.[0]?.text.trim() || "Neutral";
        } catch (error) {
            return "Neutral";
        }
    };
    
    const handleJournalSave = async () => {
        if (!journalText.trim() && !selectedMood) {
            alert("Please select a mood or write in your journal.");
            return;
        }
        const sentiment = await getSentiment(journalText);

        try {
            await addDoc(collection(db, "journals"), {
                userId: auth.currentUser.uid,
                mood: selectedMood,
                entry: journalText,
                sentiment: sentiment,
                createdAt: serverTimestamp(),
            });

            await updateWellnessStreak();
            
            alert("Your journal entry has been saved!");
            if (sentiment === 'Negative') {
                alert("It seems like you're having a tough time. Remember, our AI assistant and counselors are here if you need to talk.");
            }
            setJournalText('');
            setSelectedMood('');

        } catch (error) {
            console.error("Error saving journal entry: ", error);
            alert("Could not save your entry. Please try again.");
        }
    };

    const renderResults = () => {
        let severity = '';
        let recommendation = '';
        if (score <= 4) {
            severity = 'Minimal anxiety';
            recommendation = 'Your results suggest you have minimal anxiety. Keep up with your healthy habits! Explore our Resource Hub for wellness tips.';
        } else if (score <= 9) {
            severity = 'Mild anxiety';
            recommendation = 'Your results suggest mild anxiety. This is common. Consider trying some of the relaxation exercises in our Resource Hub or talking to our AI assistant.';
        } else if (score <= 14) {
            severity = 'Moderate anxiety';
            recommendation = 'Your results suggest moderate anxiety. It may be helpful to talk about what you are experiencing. We recommend chatting with our AI assistant or booking an appointment with a counselor.';
        } else {
            severity = 'Severe anxiety';
            recommendation = 'Your results suggest severe anxiety. We strongly recommend you book an appointment with one of our counselors to discuss what you are going through. You are not alone.';
        }

        return (
            <div className="text-center">
                <h2 className="text-2xl font-bold mb-4">Your Score: {score}</h2>
                <h3 className="text-xl font-semibold mb-2">{severity}</h3>
                <p className="bg-indigo-50 p-4 rounded-lg">{recommendation}</p>
                <button onClick={() => navigate('dashboard')} className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-lg">Back to Dashboard</button>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-white shadow-md">
                <div className="container mx-auto px-6 py-4 flex items-center">
                    <button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    <h1 className="text-xl font-bold text-gray-800 ml-4">Wellness Check-in</h1>
                </div>
            </header>
            <main className="container mx-auto p-6">
                <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
                    {view === 'main' && (
                        <div>
                             <h2 className="text-2xl font-bold mb-4">Daily Journal & Mood Log</h2>
                             <p className="text-gray-600 mb-6">Take a moment to reflect. How are you feeling today?</p>
                             <div className="mb-4">
                                <label className="block text-gray-700 font-bold mb-2">Today's Mood</label>
                                <div className="flex justify-around">
                                    {['😊', '🙂', '😐', '😕', '😢'].map(mood => (
                                        <button key={mood} onClick={() => setSelectedMood(mood)} className={`text-4xl p-2 rounded-full ${selectedMood === mood ? 'bg-indigo-200' : 'hover:bg-gray-200'}`}>{mood}</button>
                                    ))}
                                </div>
                            </div>
                             <textarea value={journalText} onChange={(e) => setJournalText(e.target.value)} className="w-full h-32 p-2 border rounded-md" placeholder="Write about your day... (Private)"></textarea>
                             <button onClick={handleJournalSave} className="w-full mt-4 bg-green-500 text-white py-2 rounded-md">Save Entry</button>
                             <div className="mt-8">
                                <h3 className="text-lg font-bold mb-2">Recent Entries</h3>
                                <div className="space-y-2">
                                    {journalEntries.map(entry => (
                                        <div key={entry.id} className="p-2 border-l-4 flex items-center">
                                            <span className="text-2xl mr-4">{entry.mood}</span>
                                            <div>
                                                <p className="text-sm text-gray-700 truncate">{entry.entry}</p>
                                                <p className="text-xs text-gray-400">{entry.createdAt?.toDate().toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                             </div>
                             <hr className="my-8"/>
                             <h2 className="text-2xl font-bold mb-4">Anxiety Screening</h2>
                             <p className="text-gray-600 mb-4">This optional, AI-personalized screening can help you understand your anxiety levels. It's confidential and takes about 2 minutes.</p>
                             <button onClick={handleStartAssessment} className="w-full bg-indigo-600 text-white py-2 rounded-md">Start AI Assessment</button>
                        </div>
                    )}
                    {view === 'gad7' && (
                         <div>
                            <h2 className="text-2xl font-bold mb-4">Wellness Assessment</h2>
                            <p className="text-sm text-gray-500 mb-6">Over the last 2 weeks, how often have you been bothered by the following problems?</p>
                            {questionsLoading ? <p>Generating personalized questions...</p> :
                                assessmentQuestions.map((q, i) => (
                                    <div key={i} className="mb-6">
                                        <p className="font-semibold mb-2">{i+1}. {q}</p>
                                        <div className="flex justify-between text-sm flex-wrap">
                                            {['Not at all (0)', 'Several days (1)', 'More than half (2)', 'Nearly every day (3)'].map((label, val) => (
                                                <label key={val} className="flex items-center space-x-2 p-1">
                                                    <input type="radio" name={`q${i}`} value={val} onChange={() => handleAnswerChange(i, val)} checked={answers[i] == val} />
                                                    <span>{label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            }
                            <button onClick={calculateScore} disabled={Object.keys(answers).length < 7 || questionsLoading} className="w-full bg-indigo-600 text-white py-2 rounded-md disabled:bg-indigo-300">See My Results</button>
                        </div>
                    )}
                    {view === 'results' && renderResults()}
                </div>
            </main>
        </div>
    );
};

// --- Resource Hub Page ---
const YouTubePlayerModal = ({ videoId, onClose }) => {
    if (!videoId) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50">
            <div className="bg-black p-2 rounded-lg shadow-lg w-full max-w-3xl aspect-video relative">
                <button onClick={onClose} className="absolute -top-4 -right-4 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center z-10 font-bold text-lg">&times;</button>
                <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                ></iframe>
            </div>
        </div>
    );
};

const ResourceHubPage = ({ navigate, userData }) => {
    const [videos, setVideos] = useState([]);
    const [music, setMusic] = useState([]);
    const [loading, setLoading] = useState({ videos: true, music: true });
    const [videoSearchQuery, setVideoSearchQuery] = useState('');
    const [musicSearchQuery, setMusicSearchQuery] = useState('lofi hip hop radio');
    const [activeTab, setActiveTab] = useState('videos');
    const [playingVideoId, setPlayingVideoId] = useState(null);

    const YOUTUBE_API_KEY = "AIzaSyAn7-XUpOTuep4RKLpYRX0SVRKulr9e5ug";
    
    const getAIYoutubeQuery = async () => {
        const q = query(collection(db, "journals"), where("userId", "==", auth.currentUser.uid), orderBy("createdAt", "desc"), limit(3));
        const querySnapshot = await getDocs(q);
        const journalEntries = querySnapshot.docs.map(doc => doc.data().entry).join(' ');

        if (!journalEntries && !userData?.lastAssessmentScore) {
            return "guided meditation for students";
        }

        let context = `Based on these recent journal entries: "${journalEntries}". `;
        if(userData?.lastAssessmentScore) {
            context += `The user's last anxiety score was ${userData.lastAssessmentScore} (out of 21). `;
        }

        const systemPrompt = `You are a helpful assistant. Analyze the user's journal entries and anxiety score to suggest a concise, effective YouTube search query for mental wellness videos. The query should be 3-5 words long. Respond with ONLY the search query.`;
        const prompt = context;
        const apiKey = "AIzaSyAEW0X0jdef4lM_kQEHuoobk23dJAZ8G0A";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: systemPrompt }] } };
        
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            const result = await response.json();
            return result.candidates?.[0]?.content?.parts?.[0]?.text.trim() || "guided meditation for students";
        } catch (error) {
            return "guided meditation for students";
        }
    };
    
    const fetchContent = async (query, type) => {
        setLoading(prev => ({ ...prev, [type]: true }));
        try {
            const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=9&q=${query}&type=video&key=${YOUTUBE_API_KEY}`);
            const data = await response.json();
            if (type === 'videos') setVideos(data.items || []);
            else setMusic(data.items || []);
        } catch (error) {
            console.error(`Error fetching youtube ${type}:`, error);
            alert(`Could not fetch ${type}. Please check the API key and try again.`);
        }
        setLoading(prev => ({ ...prev, [type]: false }));
    };
    
    useEffect(() => {
        const initHub = async () => {
            const personalizedQuery = await getAIYoutubeQuery();
            setVideoSearchQuery(personalizedQuery);
            fetchContent(personalizedQuery, 'videos');
            fetchContent('lofi hip hop radio for studying', 'music');
        };
        if(userData) {
           initHub();
        }
    }, [userData]);
    
    const handleSearch = (e) => {
        e.preventDefault();
        if (activeTab === 'videos') {
            fetchContent(videoSearchQuery, 'videos');
        } else {
            fetchContent(musicSearchQuery, 'music');
        }
    };
    
    const renderContent = (content, type) => {
         if (loading[type]) return <p>Loading {type}...</p>;
         return (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {content.map(item => (
                    <div key={item.id.videoId} className="bg-white rounded-lg shadow-lg overflow-hidden cursor-pointer" onClick={() => setPlayingVideoId(item.id.videoId)}>
                        <img src={item.snippet.thumbnails.high.url} alt={item.snippet.title} className="w-full h-40 object-cover"/>
                        <div className="p-4">
                            <h3 className="font-bold text-sm h-12 overflow-hidden">{item.snippet.title}</h3>
                            <p className="text-xs text-gray-500">{item.snippet.channelTitle}</p>
                        </div>
                    </div>
                ))}
            </div>
         );
    }

    return (
         <div className="min-h-screen bg-gray-100">
            <header className="bg-white shadow-md">
                <div className="container mx-auto px-6 py-4 flex items-center">
                    <button onClick={() => navigate('dashboard')} className="text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg></button>
                    <h1 className="text-xl font-bold text-gray-800 ml-4">Resource Hub</h1>
                </div>
            </header>
            <main className="container mx-auto p-6">
                 <div className="max-w-4xl mx-auto">
                    <div className="mb-4 border-b border-gray-200">
                        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                            <button onClick={() => setActiveTab('videos')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'videos' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                                Wellness Videos
                            </button>
                            <button onClick={() => setActiveTab('music')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'music' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                                Focus & Relaxation Music
                            </button>
                        </nav>
                    </div>

                    <form onSubmit={handleSearch} className="mb-8 flex">
                        <input
                            type="text"
                            value={activeTab === 'videos' ? videoSearchQuery : musicSearchQuery}
                            onChange={(e) => activeTab === 'videos' ? setVideoSearchQuery(e.target.value) : setMusicSearchQuery(e.target.value)}
                            placeholder={`Search for ${activeTab}...`}
                            className="flex-grow p-2 border rounded-l-md"
                        />
                        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-r-md">Search</button>
                    </form>

                    {activeTab === 'videos' ? renderContent(videos, 'videos') : renderContent(music, 'music')}
                 </div>
            </main>
            <YouTubePlayerModal videoId={playingVideoId} onClose={() => setPlayingVideoId(null)} />
        </div>
    );
};


// --- 3. MAIN APP COMPONENT (Router) ---
const App = () => {
    const [currentPage, setCurrentPage] = useState('loading');
    const [pageProps, setPageProps] = useState({});
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = (page, props = {}) => {
        setCurrentPage(page);
        setPageProps(props);
    };

    useEffect(() => {
        // Load external scripts
        const scripts = [
            "https://meet.jit.si/external_api.js",
            "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
            "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
            "https://cdnjs.cloudflare.com/ajax/libs/tone/14.7.77/Tone.js"
        ];
        
        scripts.forEach(src => {
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            document.body.appendChild(script);
        });

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const userDoc = await getDoc(doc(db, "users", currentUser.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    setUserData(data);
                    setUser(currentUser);
                    if (data.role === 'counselor') {
                        navigate('counselorDashboard');
                    } else {
                        navigate('dashboard');
                    }
                } else { // Handle case where user exists in Auth but not Firestore
                     signOut(auth);
                }
            } else {
                setUser(null);
                setUserData(null);
                navigate('landing');
            }
            setLoading(false);
        });
        
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await signOut(auth);
    };
    
    const renderPage = () => {
        if (loading) {
            return <div className="flex justify-center items-center h-screen"><div>Loading...</div></div>;
        }
        switch (currentPage) {
            case 'auth':
                return <AuthPage navigate={navigate} onLoginSuccess={() => setLoading(true)} />;
            case 'dashboard':
                return <DashboardPage navigate={navigate} userData={userData} handleLogout={handleLogout} />;
            case 'counselorDashboard':
                return <CounselorDashboardPage navigate={navigate} userData={userData} handleLogout={handleLogout} />;
            case 'chatbot':
                return <ChatbotPage navigate={navigate} />;
            case 'booking':
                return <BookingPage navigate={navigate} userData={userData} />;
            case 'history':
                return <ConversationHistoryPage navigate={navigate} />;
            case 'studentAppointments':
                return <StudentAppointmentsPage navigate={navigate} />;
            case 'videoCall':
                return <VideoCallPage navigate={navigate} appointmentId={pageProps.appointmentId} userData={userData} />;
            case 'wellnessCheckin':
                return <WellnessCheckinPage navigate={navigate} userData={userData} />;
            case 'resourceHub':
                return <ResourceHubPage navigate={navigate} userData={userData} />;
            case 'landing':
            default:
                return <LandingPage navigate={navigate} />;
        }
    };

    return <div>{renderPage()}</div>;
};

export default App;

