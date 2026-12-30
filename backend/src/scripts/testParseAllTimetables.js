const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");

async function parsePdfTimetable(filePath) {
  const data = fs.readFileSync(filePath);
  const parser = new PDFParse({ data });
  await parser.load();
  const res = await parser.getText();
  const text = res.text;

  // 1. Metadata Extraction
  const academicYearMatch = text.match(/ACADEMIC YEAR\s*:\s*(\d{4}[–-]\d{2,4})/i);
  const classMatch = text.match(/Class\s*:\s*(?:B\.Tech\s*[–-]\s*)?([^\n\r]+?)(?:Class Teacher|$)/i);
  const teacherMatch = text.match(/Class Teacher\s*:\s*([^L\n\r]+?)(?:Lecture Hall|$)/i);
  const hallMatch = text.match(/Lecture Hall\s*:\s*([^\n\r]+)/i);
  const commencementMatch = text.match(/COMMENCEMENT OF INSTRUCTION\s*:\s*(\d{2}[–-]\d{2}[–-]\d{4})/i);
  const closureMatch = text.match(/CLOSURE OF INSTRUCTION\s*:\s*(\d{2}[–-]\d{2}[–-]\d{4})/i);

  const metadata = {
    academicYear: academicYearMatch ? academicYearMatch[1].trim() : "2026-27",
    classInfo: classMatch ? classMatch[1].trim() : "",
    classTeacher: teacherMatch ? teacherMatch[1].trim() : "",
    lectureHall: hallMatch ? hallMatch[1].trim() : "316",
    effectiveFrom: commencementMatch ? commencementMatch[1].trim() : "29-06-2026",
    instructionClosure: closureMatch ? closureMatch[1].trim() : "31-10-2026"
  };

  // 2. Course table mapping (bottom section)
  const courses = [];
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const courseHeaderIdx = lines.findIndex(l => /Course Code/i.test(l));

  if (courseHeaderIdx !== -1) {
    for (let i = courseHeaderIdx + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/TOTAL/i.test(line) || /-- \d+ of \d+ --/i.test(line)) break;

      const courseMatch = line.match(/^([0-9A-Z]{8})\s+(.+?)\s+([0-9.]+)\s+([A-Z]{2,5})\s+(.+?)\s+(\d+)\s+(\d+)$/);
      if (courseMatch) {
        courses.push({
          code: courseMatch[1],
          title: courseMatch[2].trim(),
          credits: parseFloat(courseMatch[3]),
          facultyCode: courseMatch[4],
          facultyName: courseMatch[5].trim(),
          hoursAllotted: parseInt(courseMatch[7], 10)
        });
      } else {
        const altMatch = line.match(/^(.+?)\s+([A-Z]{2,5})\s+(.+?)\s+(\d+)\s+(\d+)$/);
        if (altMatch && !/Library|Sports/i.test(altMatch[1])) {
          courses.push({
            code: altMatch[1].trim().toUpperCase().replace(/\s+/g, "_"),
            title: altMatch[1].trim(),
            credits: 0,
            facultyCode: altMatch[2],
            facultyName: altMatch[3].trim(),
            hoursAllotted: parseInt(altMatch[5], 10)
          });
        }
      }
    }
  }

  // 3. Day block extraction
  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const dayTokens = {};
  
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const nextD = days[i + 1] || "Course Code";
    const startIdx = text.indexOf(d);
    const endIdx = text.indexOf(nextD, startIdx + 3);
    if (startIdx !== -1 && endIdx !== -1) {
      const daySlice = text.substring(startIdx + 3, endIdx);
      dayTokens[d] = daySlice.split("\n").map(s => s.trim()).filter(Boolean);
    }
  }

  return { metadata, courses, dayTokens };
}

(async () => {
  const filePath = "F:/SVREC/reference data/3-1 timetable- CSE A.pdf";
  const result = await parsePdfTimetable(filePath);
  console.log("=== CSE A Day Tokens ===");
  for (const [day, tokens] of Object.entries(result.dayTokens)) {
    console.log(`${day} (${tokens.length} tokens):`, tokens);
  }
})().catch(console.error);
