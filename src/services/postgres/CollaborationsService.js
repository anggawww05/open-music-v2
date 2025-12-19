const { Pool } = require('pg');
const { randomBytes } = require('crypto');
let _nanoid;
(async () => { ({ nanoid: _nanoid } = await import('nanoid')); })();
function nanoid(size = 16) {
  if (typeof _nanoid === 'function') return _nanoid(size);
  return randomBytes(Math.ceil(size / 2)).toString('hex').slice(0, size);
}
const InvariantError = require('../../exceptions/InvariantError');
const NotFoundError = require('../../exceptions/NotFoundError');

class CollaborationsService {
  constructor() {
    this._pool = new Pool();
  }

  async addCollaboration(playlistId, userId) {
    
    const id = `collab-${nanoid(16)}`;

    const query = {
      text: 'INSERT INTO collaborations VALUES($1, $2, $3) RETURNING id',
      values: [id, playlistId, userId],
    };

    try {
      const result = await this._pool.query(query);
      return result.rows[0].id;
    } catch (error) {
      if (error.constraint === 'unique_playlist_id_and_user_id') {
         throw new InvariantError('Kolaborasi sudah ada pada playlist ini');
      }
      if (error.code === '23503') {
         throw new NotFoundError('Gagal menambahkan kolaborator. Playlist atau User Id tidak valid');
      }
      throw error;
    }
  }

  async deleteCollaboration(playlistId, userId) {
    const query = {
      text: 'DELETE FROM collaborations WHERE playlist_id = $1 AND user_id = $2 RETURNING id',
      values: [playlistId, userId],
    };

    const result = await this._pool.query(query);

    if (!result.rowCount) {
      throw new InvariantError('Kolaborasi gagal dihapus. Kolaborasi tidak ditemukan');
    }
  }

  async verifyCollaborator(playlistId, userId) {
    const query = {
      text: 'SELECT id FROM collaborations WHERE playlist_id = $1 AND user_id = $2',
      values: [playlistId, userId],
    };

    const result = await this._pool.query(query);

    if (!result.rowCount) {
      throw new InvariantError('Kolaborasi tidak ditemukan');
    }
  }
}

module.exports = CollaborationsService;