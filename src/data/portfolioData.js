// ============================================================
// PORTFOLIO DATA — Adit Kolhe
// Source: Resume + GitHub (github.com/adit1584)
// ============================================================

export const profile = {
  name: 'Adit Kolhe',
  role: 'Full Stack',
  roleAccent: 'Developer',
  role2: 'Hackathon',
  role2Accent: 'Builder',
  location: 'Bhopal, MP · India',
  status: 'Open to jobs & internships',
  bio: [
    "I'm Adit Kolhe, a Computer Science (Data Science) student at LNCT Bhopal, graduating in July 2027.",
    'I build across the full stack, from React interfaces and Node or FastAPI backends to the ML pipelines behind them. Right now I am going deep on the MERN stack and DSA.',
  ],
  education: [
    { title: 'B.Tech CSE, Data Science specialisation', sub: 'Lakshmi Narain College of Technology, Bhopal · Graduating Jul 2027' },
    { title: 'Higher Secondary, PCM + PE', sub: 'St. Joseph Co-Ed Senior Secondary School, Bhopal · Apr 2023' },
  ],
  stats: [
    { value: '13+', label: 'Repositories' },
    { value: '5+', label: 'Certifications' },
    { value: '9', label: 'Projects built' },
  ],
}

export const achievements = [
  { big: 'Finalist', title: 'TIT Srijan National Level Hackathon 2026', detail: 'Built SherySense AI, an AI-powered developer tool, and reached the national finals.' },
  { big: '40%', title: 'User engagement uplift', detail: 'Metrops, an AI-based train management system built for Smart India Hackathon 2025.' },
  { big: '92%', title: 'Forecasting accuracy', detail: 'Stock Price Analyzer, an ML system trained on historical market data.' },
  { big: 'GDG', title: 'GDG Bhopal Vibe Coding Event', detail: 'Built AI Cricket Coach, with batting analysis and personalised training.' },
]

export const projects = [
  {
    id: 2,
    title: 'SherySense AI',
    subtitle: 'TIT Srijan National Hackathon 2026 — Finalist',
    description:
      'AI-powered developer tool built for TIT Srijan National Level Hackathon 2026. An intelligent coding assistant designed to streamline development workflows with real-time AI insights.',
    achievement: 'National Level Finalist',
    tech: ['React.js', 'AI', 'JavaScript', 'Node.js'],
    tags: ['Hackathon', 'AI', 'React'],
    github: 'https://github.com/LAB-102-Tit-Srijan/LAB-102-DevForge',
    featured: false,
  },
  {
    id: 9,
    title: 'CyberSentinel',
    subtitle: 'Agentic security monitoring',
    description:
      'An evidence-grounded security monitoring and investigation system. It collects security events, flags suspicious activity with fixed detection rules, groups it into incidents, and has AI agents investigate each one. Every claim is checked against stored evidence, and response actions need an analyst’s approval.',
    achievement: null,
    tech: ['React.js', 'Node.js', 'MongoDB', 'AI agents', 'Docker'],
    tags: ['AI', 'Security', 'Full stack'],
    github: 'https://github.com/adit1584/cybersentinel',
    featured: false,
  },
  {
    id: 1,
    title: 'Metrops',
    subtitle: 'Smart India Hackathon 2025',
    description:
      'AI-based train management system with a responsive, real-time UI. Focused on seamless navigation, performance optimisation, and intuitive UX — built as a national-level hackathon submission.',
    achievement: '↑ 40% User Engagement',
    tech: ['React.js', 'JavaScript', 'CSS', 'HTML'],
    tags: ['Hackathon', 'AI', 'React'],
    github: 'https://github.com/adit1584',
    featured: true,
  },
  {
    id: 3,
    title: 'AI Cricket Coach',
    subtitle: 'GDG Bhopal — Vibe Coding Event',
    description:
      'AI-powered cricket coaching application built at the GDG Bhopal Friendly Vibe Coding Event. Provides intelligent batting analysis, form feedback, and personalised training recommendations.',
    achievement: null,
    tech: ['Python', 'AI', 'React.js', 'FastAPI'],
    tags: ['AI', 'GDG', 'React'],
    github: 'https://github.com/adit1584/Ai-Cricket-Coach',
    featured: false,
  },
  {
    id: 4,
    title: 'Stock Price Analyzer',
    subtitle: 'ML Prediction System',
    description:
      'ML-powered application that analyses historical stock market data and predicts future prices using feature engineering and model training.',
    achievement: '92% Forecasting Accuracy',
    tech: ['Python', 'Scikit-learn', 'Pandas', 'NumPy', 'Matplotlib'],
    tags: ['ML', 'Data Science', 'Python'],
    github: 'https://github.com/adit1584/Stock-Price-Analyzer-and-Predictor',
    featured: false,
  },
  {
    id: 5,
    title: 'Email Spam Detector',
    subtitle: 'NLP Classifier',
    description:
      'Binary email classifier using NLP and TF-IDF feature extraction to distinguish spam from legitimate emails. OIBSIP Task 4 submission.',
    achievement: null,
    tech: ['Python', 'NLP', 'TF-IDF', 'ML'],
    tags: ['NLP', 'ML', 'Python'],
    github: 'https://github.com/adit1584/OIBSIP_datascience_task4',
    featured: false,
  },
  {
    id: 6,
    title: 'Frontend Battle R1',
    subtitle: 'Competitive Submission',
    description:
      'High-pressure competitive frontend submission showcasing advanced HTML/CSS skills under strict time constraints.',
    achievement: null,
    tech: ['HTML', 'CSS'],
    tags: ['Frontend', 'Competition'],
    github: 'https://github.com/adit1584/FrontEnd-Battle---R1',
    featured: false,
  },
  {
    id: 7,
    title: 'Quiz App',
    subtitle: 'Python CLI App',
    description:
      'Python-based quiz application with file handling and local database access for persistent score tracking.',
    achievement: null,
    tech: ['Python'],
    tags: ['Python'],
    github: 'https://github.com/adit1584/Quiz-Using-Python-',
    featured: false,
  },
  {
    id: 8,
    title: 'Login / Register',
    subtitle: 'Auth System',
    description:
      'Student login and registration system with local credential storage and clean Python authentication logic.',
    achievement: null,
    tech: ['Python'],
    tags: ['Python', 'Auth'],
    github: 'https://github.com/adit1584/Basic-Login-Register-using-Python-',
    featured: false,
  },
]

export const skills = {
  Languages: ['HTML5', 'CSS3', 'JavaScript', 'Python', 'Java'],
  Frameworks: [
    'React.js',
    'Tailwind CSS',
    'FastAPI',
    'EJS',
    'React Hook Form',
    'Pandas',
    'NumPy',
    'Matplotlib',
    'Scikit-learn',
    'TensorFlow',
    'PyTorch',
    'OpenCV',
  ],
  Tools: [
    'MySQL',
    'MongoDB',
    'Redis',
    'Git',
    'GitHub',
    'Jupyter Notebook',
    'Figma',
    'Postman',
    'Power BI',
    'Vercel',
    'Apache',
    'Cisco',
  ],
}

export const certifications = [
  {
    issuer: 'Deloitte',
    name: 'Data Analytics Job Simulation',
    year: '2024',
    emoji: '📊',
  },
  {
    issuer: 'Infosys Springboard',
    name: 'Data Structures & Algorithms Using Java',
    year: '2024',
    emoji: '☕',
  },
  {
    issuer: 'Sheryians Coding School',
    name: 'MERN Stack Development & DSA',
    year: '2024',
    emoji: '🌐',
  },
  {
    issuer: 'Cisco Networking Academy',
    name: 'Introduction to Modern AI',
    year: '2024',
    emoji: '🤖',
  },
  {
    issuer: 'Google Cloud',
    name: 'Generative AI Certificate',
    year: '2024',
    emoji: '☁️',
  },
]

export const socials = {
  github: 'https://github.com/adit1584',
  linkedin: 'https://www.linkedin.com/in/aditkolhe',
  instagram: 'https://www.instagram.com/aditkolhe_/',
  credly: 'https://www.credly.com/users/adit-kolhe',
  email: 'aditkolhe4@gmail.com',
}

export const marqueeItems = [
  'HTML5', 'CSS3', 'JavaScript', 'Python', 'Java',
  'React.js', 'Tailwind CSS', 'FastAPI', 'NumPy', 'Pandas',
  'Scikit-learn', 'TensorFlow', 'OpenCV', 'PyTorch',
  'MySQL', 'MongoDB', 'Redis', 'Git', 'Figma', 'Power BI', 'Vercel',
]
