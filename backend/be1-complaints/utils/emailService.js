const nodemailer = require("nodemailer");

const sendEmail = async (mailOptions) => {
    if (process.env.DEMO_MODE === "true") {
        console.log("📨 [SIMULATED EMAIL]");
        console.log("To:", mailOptions.to);
        console.log("Subject:", mailOptions.subject);
        console.log("Body:", mailOptions.html || mailOptions.text);
        return { response: "Simulated Email Sent" };
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.ADMIN_EMAIL,
            pass: process.env.ADMIN_PASS
        }
    });

    return transporter.sendMail(mailOptions);
};

module.exports = { sendEmail };
