import { PrismaClient, Role, GatePassStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting Demo Database Seeding...');

    // 1. Cleanup existing data
    await prisma.notification.deleteMany();
    await prisma.gatePass.deleteMany();
    await prisma.studentMentor.deleteMany();
    await prisma.user.deleteMany();

    console.log('🧹 Cleaned up existing data');

    // 2. Create Users

    // HOD
    const hod = await prisma.user.create({
        data: {
            email: 'hod.demo@vnrvjiet.in',
            name: 'Dr. HOD Demo',
            role: Role.HOD,
            mobile: '9999999990'
        }
    });
    console.log('👤 Created HOD:', hod.email);

    // Mentor
    const mentor = await prisma.user.create({
        data: {
            email: 'mentor.demo@vnrvjiet.in',
            name: 'Prof. Mentor Demo',
            role: Role.MENTOR,
            mobile: '9999999991'
        }
    });
    console.log('👤 Created Mentor:', mentor.email);

    // Security
    const security = await prisma.user.create({
        data: {
            email: 'security.demo@vnrvjiet.in',
            name: 'Chief Security Officer',
            role: Role.SECURITY,
            mobile: '9999999992'
        }
    });
    console.log('👤 Created Security:', security.email);

    // Admin (using SECURITY role or HOD role based on implementation, assuming HOD has admin rights or separate Admin logic)
    // Schema has no ADMIN role, so likely HOD or specific logic. I'll create a user who might be treated as admin or just another HOD.
    const admin = await prisma.user.create({
        data: {
            email: 'admin.demo@vnrvjiet.in',
            name: 'System Admin',
            role: Role.HOD, // Assuming HOD has high privileges
            mobile: '9999999993'
        }
    });
    console.log('👤 Created Admin:', admin.email);

    // Student
    const student = await prisma.user.create({
        data: {
            email: 'student.demo@vnrvjiet.in',
            name: 'Rahul Student',
            role: Role.STUDENT,
            mobile: '9999999994',
            parentMobile: '8888888888'
        }
    });
    console.log('👤 Created Student:', student.email);

    // 3. Relationships

    // Assign Mentor to Student
    await prisma.studentMentor.create({
        data: {
            studentId: student.id,
            mentorId: mentor.id
        }
    });
    console.log('🔗 Assigned Mentor to Student');

    // 4. Create Sample Data (Gate Passes)

    // Approved Pass
    await prisma.gatePass.create({
        data: {
            studentId: student.id,
            mentorId: mentor.id,
            reason: 'Going home for weekend',
            status: GatePassStatus.APPROVED,
            qrToken: 'demo-qr-token-123',
            qrValid: true,
            qrGeneratedAt: new Date(),
            appliedAt: new Date(Date.now() - 86400000) // Yesterday
        }
    });

    // Pending Pass
    await prisma.gatePass.create({
        data: {
            studentId: student.id,
            mentorId: mentor.id,
            reason: 'Medical Checkup',
            status: GatePassStatus.PENDING,
            appliedAt: new Date()
        }
    });

    // Utilized Pass (History)
    await prisma.gatePass.create({
        data: {
            studentId: student.id,
            mentorId: mentor.id,
            reason: 'Urgent Family Work',
            status: GatePassStatus.UTILIZED,
            appliedAt: new Date(Date.now() - 172800000), // 2 days ago
            updatedAt: new Date(Date.now() - 170000000),
            scannedAt: new Date(Date.now() - 170000000)
        }
    });

    console.log('📄 Created Sample Gate Passes');
    console.log('✅ Demo Database Seeded Successfully');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
