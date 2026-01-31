#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface Meeting {
  days: string[];
  start: number;
  end: number;
  location?: string;
}

interface Group {
  groupId: string;
  rawText?: string;
  meetings: Meeting[];
}

interface Course {
  code: string;
  name: string;
  groups: Group[];
}

interface CliOptions {
  input: string;
  out: string;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    input: 'solver_input.json',
    out: 'out.json'
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--input') {
      const value = argv[++i];
      if (!value) throw new Error('--input requires a file path');
      options.input = value;
    } else if (arg === '--out') {
      const value = argv[++i];
      if (!value) throw new Error('--out requires a file path');
      options.out = value;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function validateCourse(course: any): course is Course {
  if (!course || typeof course !== 'object') throw new Error('Course must be an object');
  const { code, name, groups } = course;
  if (typeof code !== 'string' || !code.trim()) throw new Error('Course code must be a string');
  if (typeof name !== 'string' || !name.trim()) throw new Error('Course name must be a string');
  if (!Array.isArray(groups) || groups.length === 0) throw new Error(`Course ${code} must have at least one group`);

  groups.forEach((group, idx) => {
    if (!group || typeof group !== 'object') throw new Error(`Group ${idx} in course ${code} must be an object`);
    if (typeof group.groupId !== 'string' || !group.groupId.trim()) {
      throw new Error(`Group ${idx} in course ${code} must have a string groupId`);
    }
    if (!Array.isArray(group.meetings)) {
      throw new Error(`Group ${group.groupId} in course ${code} must provide meetings array`);
    }
    group.meetings.forEach((meeting, meetIdx) => {
      if (!meeting || typeof meeting !== 'object') {
        throw new Error(`Meeting ${meetIdx} in course ${code} group ${group.groupId} must be an object`);
      }
      const { days, start, end } = meeting;
      if (!Array.isArray(days) || days.length === 0 || !days.every((d) => typeof d === 'string' && d.trim())) {
        throw new Error(`Meeting ${meetIdx} in course ${code} group ${group.groupId} must have valid days`);
      }
      if (typeof start !== 'number' || typeof end !== 'number' || start >= end) {
        throw new Error(`Meeting ${meetIdx} in course ${code} group ${group.groupId} must have valid start/end`);
      }
    });
  });

  return true;
}

async function main() {
  const options = parseArgs(process.argv);
  const inputPath = resolve(process.cwd(), options.input);
  const outPath = resolve(process.cwd(), options.out);
  const file = await readFile(inputPath, 'utf-8');
  const data = JSON.parse(file);
  if (!Array.isArray(data)) throw new Error('Input must be an array of courses');

  data.forEach((course) => validateCourse(course));

  const coursesCount = data.length;
  const groupsCount = data.reduce((acc, course) => acc + course.groups.length, 0);

  console.log(`Input: ${inputPath}`);
  console.log(`Output: ${outPath}`);
  console.log(`Courses: ${coursesCount}`);
  console.log(`Groups: ${groupsCount}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
