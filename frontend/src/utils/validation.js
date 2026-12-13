export const AUDIT_FILE_TYPES = {
  'text/csv': '.csv',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/pdf': '.pdf',
};

export const SOP_FILE_TYPES = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/msword': '.doc',
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

function extension(fileName) {
  return fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
}

export function validateFiles(files, allowedTypes) {
  const allowedExtensions = Object.values(allowedTypes);
  const errors = [];

  files.forEach((file) => {
    const ext = extension(file.name);
    const typeOk = allowedTypes[file.type] || allowedExtensions.includes(ext);
    if (!typeOk) {
      errors.push(`${file.name} is not an allowed format.`);
    }
    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name} exceeds the 10 MB size limit.`);
    }
  });

  return errors;
}

export function validateAuditForm({ clientId, employeeId, category, files }) {
  const errors = {};
  if (!clientId) errors.clientId = 'Select a client.';
  if (!employeeId) errors.employeeId = 'Select an employee.';
  if (!category) errors.category = 'Select a work category.';
  if (!files.length) errors.files = 'Upload at least one work file.';
  return errors;
}

export function validateSopForm({ clientId, category, name, files }) {
  const errors = {};
  if (!clientId) errors.clientId = 'Select a client.';
  if (!category) errors.category = 'Select a category.';
  if (!name?.trim()) errors.name = 'Enter a document name.';
  if (!files.length) errors.files = 'Upload a SOP document.';
  return errors;
}
