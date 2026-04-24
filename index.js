#!/usr/bin/env node

const readline = require('readline');
const fs = require('fs');
const path = require('path');

// ─── Data File ───────────────────────────────────────────────────────────────
const DATA_FILE = path.join(__dirname, 'employees.json');

// ─── Load / Save ─────────────────────────────────────────────────────────────
function loadEmployees() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveEmployees(employees) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(employees, null, 2));
}

// ─── Readline helper ─────────────────────────────────────────────────────────
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
}

// ─── Validation ──────────────────────────────────────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidSalary(salary) {
  const n = parseFloat(salary);
  return !isNaN(n) && n >= 0;
}

function isValidAge(age) {
  const n = parseInt(age);
  return !isNaN(n) && n >= 18 && n <= 100;
}

function generateId(employees) {
  if (employees.length === 0) return 1;
  return Math.max(...employees.map(e => e.id)) + 1;
}

// ─── Display ─────────────────────────────────────────────────────────────────
function printHeader(title) {
  console.log('\n' + '═'.repeat(50));
  console.log(`  ${title}`);
  console.log('═'.repeat(50));
}

function printEmployee(emp) {
  console.log(`
  ID         : ${emp.id}
  Name       : ${emp.name}
  Age        : ${emp.age}
  Department : ${emp.department}
  Position   : ${emp.position}
  Email      : ${emp.email}
  Salary     : $${parseFloat(emp.salary).toFixed(2)}
  Joined     : ${emp.joinedAt}`);
  console.log('  ' + '─'.repeat(46));
}

// ─── CRUD Operations ─────────────────────────────────────────────────────────
async function addEmployee(employees) {
  printHeader('Add New Employee');

  const name = await ask('  Name       : ');
  if (!name) return console.log('\n  ✖  Name cannot be empty.\n');

  const ageInput = await ask('  Age        : ');
  if (!isValidAge(ageInput)) return console.log('\n  ✖  Age must be between 18 and 100.\n');

  const department = await ask('  Department : ');
  if (!department) return console.log('\n  ✖  Department cannot be empty.\n');

  const position = await ask('  Position   : ');
  if (!position) return console.log('\n  ✖  Position cannot be empty.\n');

  const email = await ask('  Email      : ');
  if (!isValidEmail(email)) return console.log('\n  ✖  Invalid email address.\n');

  const duplicate = employees.find(e => e.email.toLowerCase() === email.toLowerCase());
  if (duplicate) return console.log(`\n  ✖  Email already in use by employee #${duplicate.id}.\n`);

  const salaryInput = await ask('  Salary ($) : ');
  if (!isValidSalary(salaryInput)) return console.log('\n  ✖  Invalid salary.\n');

  const newEmp = {
    id: generateId(employees),
    name,
    age: parseInt(ageInput),
    department,
    position,
    email,
    salary: parseFloat(salaryInput).toFixed(2),
    joinedAt: new Date().toISOString().split('T')[0],
  };

  employees.push(newEmp);
  saveEmployees(employees);
  console.log(`\n  ✔  Employee "${name}" added with ID ${newEmp.id}.\n`);
}

function listEmployees(employees) {
  printHeader('All Employees');
  if (employees.length === 0) {
    console.log('  No employees found.\n');
    return;
  }
  employees.forEach(printEmployee);
  console.log(`  Total: ${employees.length} employee(s)\n`);
}

async function viewEmployee(employees) {
  printHeader('View Employee');
  const idInput = await ask('  Enter Employee ID: ');
  const id = parseInt(idInput);
  const emp = employees.find(e => e.id === id);
  if (!emp) return console.log('\n  ✖  Employee not found.\n');
  printEmployee(emp);
}

async function searchEmployee(employees) {
  printHeader('Search Employees');
  const query = await ask('  Search (name / department / position): ');
  if (!query) return console.log('\n  ✖  Search query cannot be empty.\n');

  const q = query.toLowerCase();
  const results = employees.filter(e =>
    e.name.toLowerCase().includes(q) ||
    e.department.toLowerCase().includes(q) ||
    e.position.toLowerCase().includes(q)
  );

  if (results.length === 0) return console.log('\n  No matching employees found.\n');
  console.log(`\n  Found ${results.length} result(s):`);
  results.forEach(printEmployee);
}

async function updateEmployee(employees) {
  printHeader('Update Employee');
  const idInput = await ask('  Enter Employee ID to update: ');
  const id = parseInt(idInput);
  const index = employees.findIndex(e => e.id === id);
  if (index === -1) return console.log('\n  ✖  Employee not found.\n');

  const emp = employees[index];
  console.log('\n  Leave blank to keep current value.\n');

  const name = await ask(`  Name       [${emp.name}]: `);
  const ageInput = await ask(`  Age        [${emp.age}]: `);
  const department = await ask(`  Department [${emp.department}]: `);
  const position = await ask(`  Position   [${emp.position}]: `);
  const email = await ask(`  Email      [${emp.email}]: `);
  const salaryInput = await ask(`  Salary     [${emp.salary}]: `);

  if (ageInput && !isValidAge(ageInput)) return console.log('\n  ✖  Invalid age.\n');
  if (email && !isValidEmail(email)) return console.log('\n  ✖  Invalid email.\n');
  if (salaryInput && !isValidSalary(salaryInput)) return console.log('\n  ✖  Invalid salary.\n');

  if (email && email.toLowerCase() !== emp.email.toLowerCase()) {
    const dup = employees.find(e => e.email.toLowerCase() === email.toLowerCase());
    if (dup) return console.log(`\n  ✖  Email already in use by employee #${dup.id}.\n`);
  }

  employees[index] = {
    ...emp,
    name: name || emp.name,
    age: ageInput ? parseInt(ageInput) : emp.age,
    department: department || emp.department,
    position: position || emp.position,
    email: email || emp.email,
    salary: salaryInput ? parseFloat(salaryInput).toFixed(2) : emp.salary,
  };

  saveEmployees(employees);
  console.log(`\n  ✔  Employee #${id} updated successfully.\n`);
}

async function deleteEmployee(employees) {
  printHeader('Delete Employee');
  const idInput = await ask('  Enter Employee ID to delete: ');
  const id = parseInt(idInput);
  const index = employees.findIndex(e => e.id === id);
  if (index === -1) return console.log('\n  ✖  Employee not found.\n');

  const emp = employees[index];
  const confirm = await ask(`  Delete "${emp.name}"? (yes/no): `);
  if (confirm.toLowerCase() !== 'yes') return console.log('\n  Cancelled.\n');

  employees.splice(index, 1);
  saveEmployees(employees);
  console.log(`\n  ✔  Employee "${emp.name}" deleted.\n`);
}

function showStats(employees) {
  printHeader('Statistics');
  if (employees.length === 0) return console.log('  No data available.\n');

  const salaries = employees.map(e => parseFloat(e.salary));
  const avg = salaries.reduce((a, b) => a + b, 0) / salaries.length;
  const max = Math.max(...salaries);
  const min = Math.min(...salaries);

  const deptCount = {};
  employees.forEach(e => {
    deptCount[e.department] = (deptCount[e.department] || 0) + 1;
  });

  console.log(`\n  Total Employees : ${employees.length}`);
  console.log(`  Avg Salary      : $${avg.toFixed(2)}`);
  console.log(`  Highest Salary  : $${max.toFixed(2)}`);
  console.log(`  Lowest Salary   : $${min.toFixed(2)}`);
  console.log('\n  Employees by Department:');
  Object.entries(deptCount).forEach(([dept, count]) => {
    console.log(`    ${dept.padEnd(20)} ${count}`);
  });
  console.log();
}

// ─── Main Menu ────────────────────────────────────────────────────────────────
async function mainMenu() {
  const employees = loadEmployees();

  printHeader('Employee Management System');
  console.log('  1. Add Employee');
  console.log('  2. List All Employees');
  console.log('  3. View Employee by ID');
  console.log('  4. Search Employees');
  console.log('  5. Update Employee');
  console.log('  6. Delete Employee');
  console.log('  7. Statistics');
  console.log('  8. Exit');
  console.log();

  const choice = await ask('  Select option (1-8): ');

  switch (choice) {
    case '1': await addEmployee(employees); break;
    case '2': listEmployees(employees); break;
    case '3': await viewEmployee(employees); break;
    case '4': await searchEmployee(employees); break;
    case '5': await updateEmployee(employees); break;
    case '6': await deleteEmployee(employees); break;
    case '7': showStats(employees); break;
    case '8':
      console.log('\n  Goodbye!\n');
      rl.close();
      process.exit(0);
    default:
      console.log('\n  ✖  Invalid option. Please choose 1–8.\n');
  }

  // Loop back to menu
  await mainMenu();
}

// ─── Entry Point ─────────────────────────────────────────────────────────────
console.clear();
mainMenu().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
