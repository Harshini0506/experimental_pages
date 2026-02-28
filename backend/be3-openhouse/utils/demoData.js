const demoProjects = [
    {
        title: "AI Powered Traffic Management",
        abstract: "A system that uses real-time camera feeds to optimize traffic lights and reduce congestion using deep learning models.",
        team_details: "Rahul Sharma (Lead), Ananya Singh, Kevin Peterson",
        department: "CSE",
        tags: "AI, Deep Learning, Smart City",
        domain: "Automation",
        is_software: 1,
        mentor_name: "Dr. Srinivas Rao",
        startup_potential: "yes",
        drive_link: "https://drive.google.com/demo1",
        user_name: "student.demo",
        phone_number: "9876543210"
    },
    {
        title: "Smart Irrigation System",
        abstract: "IoT based irrigation system that monitors soil moisture and weather conditions to automate water supply for crops.",
        team_details: "Priyanka Verma (Lead), David Miller",
        department: "ECE",
        tags: "IoT, Sensors, Agriculture",
        domain: "AgriTech",
        is_software: 0,
        mentor_name: "Prof. Lakshmi Narayan",
        startup_potential: "maybe",
        drive_link: "https://drive.google.com/demo2",
        user_name: "student.demo2",
        phone_number: "9123456789"
    },
    {
        title: "BlockChain Based Voting System",
        abstract: "Secure and transparent voting platform using Ethereum blockchain to ensure tamper-proof elections.",
        team_details: "Amit Patel (Lead), Sneha Reddy",
        department: "IT",
        tags: "Blockchain, Security, Ethereum",
        domain: "FinTech",
        is_software: 1,
        mentor_name: "Dr. K.V. Prasad",
        startup_potential: "yes",
        drive_link: "https://drive.google.com/demo3",
        user_name: "student.demo",
        phone_number: "9988776655"
    }
];

const demoComments = [
    {
        project_id: 1,
        user_name: "mentor.demo",
        comment_text: "Great work on the model optimization! Have you considered edge deployment?"
    },
    {
        project_id: 1,
        user_name: "hod.demo",
        comment_text: "Very relevant project for our campus traffic. Excellent presentation."
    },
    {
        project_id: 2,
        user_name: "admin.demo",
        comment_text: "We can help you set this up in the campus garden for testing."
    }
];

const demoVotes = [
    { project_id: 1, user_name: "mentor.demo", vote_type: "upvote" },
    { project_id: 1, user_name: "hod.demo", vote_type: "upvote" },
    { project_id: 2, user_name: "student.demo", vote_type: "upvote" }
];

module.exports = { demoProjects, demoComments, demoVotes };
