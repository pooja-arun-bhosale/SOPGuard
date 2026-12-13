export function getClientName(clients, clientId) {
  return clients.find((client) => client.id === clientId)?.name ?? 'Unknown client';
}

export function getEmployeeName(employees, employeeId) {
  return employees.find((employee) => employee.id === employeeId)?.name ?? 'Unknown employee';
}

export function employeesForClient(employees, clientId) {
  return employees.filter((employee) => employee.clientId === clientId);
}

export function enrichAudit(audit, clients, employees) {
  return {
    ...audit,
    clientName: getClientName(clients, audit.clientId),
    employeeName: getEmployeeName(employees, audit.employeeId),
  };
}
