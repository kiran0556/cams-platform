const mongoose = require("mongoose");

async function check502() {
  await mongoose.connect("mongodb://127.0.0.1:27017/cams");
  const { Student, User, StudentEnrollment } = require("./src/models");
  const student = await Student.findOne({ rollNumber: "24AM1A0502" });
  console.log("Student 24AM1A0502 in DB:", student);

  if (student) {
    console.log("userId on student:", student.userId);
    const user = await User.findById(student.userId);
    console.log("User for student:", user);
    const enrollment = await StudentEnrollment.findOne({ studentId: student._id });
    console.log("Enrollment for student:", enrollment);
  }
  await mongoose.disconnect();
}
check502().catch(console.error);
