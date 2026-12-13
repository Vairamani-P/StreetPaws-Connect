function write(level, fields) {
  const record = {
    timestamp: new Date().toISOString(),
    level,
    ...fields,
  };
  const output = JSON.stringify(record);
  if (level === 'error') console.error(output);
  else console.log(output);
}

const logger = {
  info(fields) {
    write('info', fields);
  },
  warn(fields) {
    write('warn', fields);
  },
  error(fields) {
    write('error', fields);
  },
};

export default logger;
