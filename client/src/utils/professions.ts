export const industryOptions = [
  { id: "health", label: "🩺 Health Professional", emoji: "🩺" },
  { id: "legal", label: "⚖️ Legal Professional", emoji: "⚖️" },
  { id: "public-servant", label: "🏛️ Public Servant (Government)", emoji: "🏛️" },
  { id: "education-training", label: "🎓 Education & Training", emoji: "🎓" },
  { id: "accounting-finance", label: "💰 Accounting & Finance", emoji: "💰" },
  { id: "architecture-engineering", label: "🏗️ Architecture & Engineering", emoji: "🏗️" },
  { id: "business-consultant", label: "📊 Business Consultant", emoji: "📊" },
  { id: "information-technology", label: "💻 Information Technology", emoji: "💻" },
  { id: "psychology-counseling", label: "🧠 Psychology & Counseling", emoji: "🧠" },
  { id: "creative-arts", label: "🎨 Creative Arts & Design", emoji: "🎨" },
  { id: "fitness-wellness", label: "💪 Fitness & Wellness", emoji: "💪" },
  { id: "other", label: "🔧 Other Professional Services", emoji: "🔧" }
];

export const professionsByIndustry: Record<string, string[]> = {
  "health": [
    "Doctor", "Nurse", "Psychiatrist", "Psychologist", "Nutritionist", 
    "Physical Therapist", "Dentist", "Pharmacist", "Medical Specialist", 
    "Healthcare Professional", "Medical Technologist", "Radiologic Technologist"
  ],
  "legal": [
    "Lawyer", "Attorney", "Legal Counsel", "Paralegal", "Legal Advisor", 
    "Judge", "Legal Consultant", "Corporate Lawyer", "Criminal Lawyer", 
    "Family Lawyer", "Immigration Lawyer", "Labor Lawyer"
  ],
  "public-servant": [
    "BIR Officer", "SEC Officer", "LTO Officer", "DTI Officer", "PRC Officer", 
    "PSA Officer", "SSS Officer", "PhilHealth Officer", "Pag-IBIG Officer", 
    "DOLE Officer", "DOF Officer", "BSP Officer", "LTFRB Officer", 
    "Government Employee", "Public Administrator", "Civil Servant"
  ],
  "education-training": [
    "Professor", "Associate Professor", "Assistant Professor", "Instructor", 
    "Teacher", "Educator", "Lecturer", "Academic", "Researcher", "Scholar", 
    "Training Specialist", "Corporate Trainer", "Curriculum Developer"
  ],
  "accounting-finance": [
    "Accountant", "CPA", "Financial Advisor", "Tax Consultant", "Auditor", 
    "Bookkeeper", "Financial Analyst", "Investment Advisor", "Banking Professional", 
    "Insurance Agent", "Financial Planner"
  ],
  "architecture-engineering": [
    "Architect", "Civil Engineer", "Mechanical Engineer", "Electrical Engineer", 
    "Structural Engineer", "Construction Manager", "Project Manager", 
    "Urban Planner", "Interior Designer", "Landscape Architect"
  ],
  "business-consultant": [
    "Management Consultant", "Business Analyst", "Strategy Consultant", 
    "Operations Manager", "HR Consultant", "Marketing Consultant", 
    "Sales Professional", "Project Manager", "Business Coach"
  ],
  "information-technology": [
    "Software Developer", "Web Developer", "Mobile App Developer", "Data Scientist", 
    "Cybersecurity Specialist", "IT Consultant", "System Administrator", 
    "Database Administrator", "Network Engineer", "UI/UX Designer"
  ],
  "psychology-counseling": [
    "Clinical Psychologist", "Counseling Psychologist", "Therapist", 
    "Marriage and Family Therapist", "Substance Abuse Counselor", 
    "Career Counselor", "Life Coach", "Mental Health Professional"
  ],
  "creative-arts": [
    "Graphic Designer", "Artist", "Photographer", "Videographer", "Writer", 
    "Content Creator", "Social Media Manager", "Brand Designer", "Illustrator"
  ],
  "fitness-wellness": [
    "Personal Trainer", "Fitness Coach", "Nutritionist", "Wellness Coach", 
    "Yoga Instructor", "Pilates Instructor", "Sports Coach", "Health Coach"
  ],
  "other": [
    "Consultant", "Freelancer", "Entrepreneur", "Creative Professional", 
    "Technical Specialist", "Service Provider", "Expert Advisor"
  ]
};

export const getAvailableProfessions = (industry: string): string[] => {
  return professionsByIndustry[industry] || [];
};

export const findIndustryByProfession = (profession: string): string | null => {
  for (const [industry, professions] of Object.entries(professionsByIndustry)) {
    if (professions.includes(profession)) {
      return industry;
    }
  }
  return null;
};