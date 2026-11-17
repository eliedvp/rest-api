// Importation des modules nécessaires
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, 'config', '.env') });

// Création de l'application Express
const app = express();

// Middleware pour lire le JSON dans les requêtes
app.use(express.json());

// Importation du modèle User
const User = require('./models/User');

// Champs modifiables par le client : liste blanche du schéma User.
// Empêche l'injection d'opérateurs MongoDB ($unset, $rename...) ou de champs non prévus.
const USER_FIELDS = ['name', 'age', 'email'];
const pickUserFields = (body) => {
  const fields = {};
  if (!body || typeof body !== 'object') return fields;
  for (const key of USER_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      fields[key] = body[key];
    }
  }
  return fields;
};

// Renvoie un code HTTP adapté à l'erreur, sans exposer les erreurs internes
const handleError = (res, error) => {
  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return res.status(400).json({ message: error.message });
  }
  if (error && error.code === 11000) {
    return res.status(409).json({ message: 'Email already in use' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Internal server error' });
};

//  ROUTES CRUD

// GET : Retourner tous les utilisateurs
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find();
    res.status(200).json(users);
  } catch (error) {
    handleError(res, error);
  }
});

// POST : Ajouter un nouvel utilisateur
app.post('/api/users', async (req, res) => {
  try {
    const newUser = new User(pickUserFields(req.body));
    await newUser.save();
    res.status(201).json(newUser);
  } catch (error) {
    handleError(res, error);
  }
});

// PUT : Modifier un utilisateur par ID
app.put('/api/users/:id', async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, pickUserFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json(updatedUser);
  } catch (error) {
    handleError(res, error);
  }
});

// DELETE : Supprimer un utilisateur par ID
app.delete('/api/users/:id', async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    handleError(res, error);
  }
});

// JSON mal formé ou autre erreur : réponse JSON sans stack trace
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: 'Invalid request body' });
  }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

module.exports = app;

// Connexion et lancement uniquement si le fichier est exécuté directement
// (pas lors d'un import par les tests).
if (require.main === module) {
  if (!process.env.MONGO_URI) {
    console.error("Variable d'environnement MONGO_URI manquante : copiez config/.env.example vers config/.env et renseignez-la.");
    process.exit(1);
  }

  // Connexion à la base de données MongoDB
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch((err) => console.error('MongoDB connection error:', err));

  // Lancement du serveur
  const PORT = process.env.PORT || 5000;
  const HOSTNAME = process.env.HOSTNAME || 'localhost';
  app.listen(PORT, () => console.log(`Server en cours sur : http://${HOSTNAME}:${PORT}`));
}
