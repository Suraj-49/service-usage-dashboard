
const express = require('express');
const cors = require('cors');
const usageRoutes = require('./routes/usage');

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/api', usageRoutes);

// Keep API errors readable, including bad filters and data file problems.
app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status === 500
      ? 'Unable to process the usage data.'
      : error.message
  });
});

app.listen(port, () => {
  console.log(`Service Usage API listening at http://localhost:${port}`);
});
