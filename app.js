const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connection = require('./db'); 
const app = express();

dotenv.config();

app.use(express.json());

const produtosRoutes = require ('./routes/produtos');
app.use ('/produtos', produtosRoutes);

module.exports = app