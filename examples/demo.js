import { calculateArrears, leaseEndDate } from '../src/index.js';
console.log(calculateArrears([{amount:1200},{amount:1200}], [{amount:1800}]));
console.log('Lease ends:', leaseEndDate('2027-01-01', 12));
