import type { PortfolioMessages } from "./portfolio.tr";

export const portfolioEn: PortfolioMessages = {
  about: {
    title: "About me",
    lead: "I don’t like leaving an idea on paper. I draw the case, wire the circuit and write the app.",
    facts: [
      { label: "University", value: "Istanbul Beykent University, Computer Engineering" },
      { label: "Team", value: "I usually lead the team" },
      { label: "Right now", value: "TanıKode, Fiksera and the fetching robot" },
    ],
  },
  projects: {
    title: "Projects",
    filterLabel: "Filter projects",
    filters: {
      all: "All",
      mobil: "Mobile",
      masa: "Desktop",
      web: "Web",
      donanim: "Hardware",
      ai: "AI",
    },
    inProgress: "In progress",
    page: "Project page",
    tryOnLaptop: "Try it on the laptop",
    playSpeaker: "Play the speaker on the desk",
    speakerAlt: "Speaker with a screen",
  },
  demos: {
    tanikode: {
      steps: [
        { title: "Question", text: "The developer asks about the code." },
        { title: "Evidence", text: "The relevant lines are found." },
        { title: "Draft", text: "The local AI writes an answer from those lines." },
        { title: "Check", text: "Anything compiler data does not support is removed." },
      ],
    },
    crewup: {
      prompt: "Who paid? Tap a name and the debts are worked out again.",
      whoPaid: "who paid?",
      perPerson: "Each person’s share:",
      settled: "All settled",
      currency: "TL",
      people: ["Ece", "Mert", "Gökhan"],
      expenses: [
        { name: "Groceries", amount: 480, payer: 0 },
        { name: "Fuel", amount: 360, payer: 1 },
        { name: "Campsite", amount: 600, payer: 2 },
      ],
    },
    robotFace: {
      title: "Ask it for something",
      description:
        "This is the robot’s own face. Pick an item and it pictures it in its eyes. It reacts to touch and follows your finger.",
      canvasLabel: "The robot’s face: two eyes",
      cola: "Cola",
      apple: "Apple",
      cup: "Cup",
      dance: "Dance",
    },
    fiksera: {
      prompt: "Vote for an idea you like and watch the order change.",
      pointsUnit: "points",
      ideas: [
        { id: "dolap", title: "Street swap cupboard", votes: 128 },
        { id: "harita", title: "Quiet study map", votes: 126 },
        { id: "arsiv", title: "Lecture note archive", votes: 125 },
      ],
    },
    kutu: {
      lockedLine: "BOX LOCKED",
      unlockedLine: "BOX UNLOCKED",
      defaultMessage: "Hello",
      inputLabel: "Send a message to the screen",
      placeholder: "Up to 16 characters",
      lock: "Lock",
      unlock: "Unlock",
    },
    turnike: {
      eyeOpenness: "Eye openness",
      waiting: "Waiting for a blink",
      watching: "Watching the eyes",
      liveOk: "Blinked: live person, may pass",
      photoNo: "Never blinked: a photo, no entry",
      blinkButton: "Blink",
      photoButton: "Show a photo",
    },
    smartCapture: {
      frameLabel: "Selection frame. Move with the arrows, resize with Shift and the arrows.",
      captureButton: "Capture",
      hint: "Drag the frame, resize it from the corner.",
      capturedUnit: "pixels captured",
      canvasLabel: "Captured area",
    },
  },
  skills: {
    title: "Skills",
    prompt: "Tap a tool to see what I made with it.",
  },
  experience: {
    title: "Education and experience",
    items: [
      {
        title: "Istanbul Beykent University",
        text: "I study Computer Engineering. For my graduation project I am building TanıKode in a team of three.",
      },
      {
        title: "YÖK Data Analysis School",
        text: "I took its data analysis courses.",
      },
    ],
  },
  contact: {
    title: "Let’s build the next machine together",
    lead: "Write to me about a project, an internship or a job.",
    email: "gokhan28012arda@gmail.com",
    githubHref: "https://github.com/Gokhan012",
    githubLabel: "GitHub: Gokhan012",
    copy: "Copy address",
    copied: "Copied",
    copyFailed: "Could not copy, press and hold",
    quickView: "Quick view",
    subjectGroupLabel: "Subject",
    subjects: {
      proje: "Project idea",
      staj: "Internship",
      is: "Job offer",
    },
    noteLabel: "Your note",
    notePlaceholder: "Hi Gökhan,",
    openEmail: "Open in email app",
    howMadeSummary: "How was this site made?",
    howMadeParagraphs: [
      "The robot comes from its real design file. The board is an original drawing with no connection to Arduino, which is a trademark of its owner. The speaker also comes from my own design file. The rooms were built on a computer with wood, stone, furniture and light captures from Poly Haven (CC0). The phone and computer models and the screenshots are illustrative. This page was made with Three.js and no template.",
      "The demos on this page are small samples that show the idea of each project; nothing you type is stored.",
    ],
  },
  quickView: {
    close: "Close",
    name: "Gökhan Arda",
    bio: "Computer engineering student at Istanbul Beykent University. I build mobile, desktop and embedded software, and I usually lead the team.",
    projectsTitle: "Projects",
  },
};
