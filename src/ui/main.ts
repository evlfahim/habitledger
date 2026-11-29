import { greet } from '../index';
const el = document.getElementById('app');
if (el) el.textContent = greet('HabitLedger');
