const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });
const { Section, Faculty } = require("../models");

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cams");
  console.log("Connected to MongoDB");

  const mvr = await Faculty.findOne({ facultyCode: "MVR" });
  const mrb = await Faculty.findOne({ facultyCode: "MRB" });
  const vsj = await Faculty.findOne({ facultyCode: "VSJ" });
  const grj = await Faculty.findOne({ facultyCode: "GRJ" });
  const sc = await Faculty.findOne({ $or: [{ facultyCode: "SC" }, { facultyCode: "SCM" }] });

  console.log("Found faculty:", {
    MVR: mvr?.name,
    MRB: mrb?.name,
    VSJ: vsj?.name,
    GRJ: grj?.name,
    SC: sc?.name
  });

  if (mvr) await Section.updateOne({ sectionName: "A" }, { $set: { classTeacherFacultyId: mvr._id, lectureHall: "316" } });
  if (mrb) await Section.updateOne({ sectionName: "B" }, { $set: { classTeacherFacultyId: mrb._id, lectureHall: "315" } });
  if (vsj) await Section.updateOne({ sectionName: "C" }, { $set: { classTeacherFacultyId: vsj._id, lectureHall: "314" } });
  if (grj) await Section.updateOne({ sectionName: "D" }, { $set: { classTeacherFacultyId: grj._id, lectureHall: "313" } });
  if (sc) await Section.updateOne({ sectionName: "E" }, { $set: { classTeacherFacultyId: sc._id, lectureHall: "312" } });

  const sections = await Section.find().populate("classTeacherFacultyId");
  sections.forEach((s) => {
    console.log(
      "Section " +
        s.sectionName +
        " | Hall: " +
        s.lectureHall +
        " | Class Teacher: " +
        (s.classTeacherFacultyId ? s.classTeacherFacultyId.name + " (" + s.classTeacherFacultyId.facultyCode + ")" : "None")
    );
  });

  await mongoose.disconnect();
  console.log("Done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
