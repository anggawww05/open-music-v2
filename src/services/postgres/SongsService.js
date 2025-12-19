const { Pool } = require('pg');
const ClientError = require('../../exceptions/ClientError');
const NotFoundError = require('../../exceptions/NotFoundError');

class SongService {
  constructor() {
    this._pool = new Pool();
  }

  async addSong({ title, year, performer, genre, duration, albumId }) {
    const nanoidMod = await import('nanoid');
    const nanoid = nanoidMod?.nanoid ?? nanoidMod?.default;
    const id = `song-${nanoid(16)}`;

    if (albumId) {
      const checkAlbum = {
        text: 'SELECT id FROM albums WHERE id = $1',
        values: [albumId],
      };
      const albumResult = await this._pool.query(checkAlbum);
      if (!albumResult.rowCount) {
        throw new NotFoundError('Album tidak ditemukan');
      }
    }

    const query = {
      text: `INSERT INTO songs(id, title, year, performer, genre, duration, album_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      values: [id, title, year, performer, genre, duration ?? null, albumId ?? null],
    };

    try {
      const result = await this._pool.query(query);
      if (!result.rowCount) {
        throw new ClientError('Lagu gagal ditambahkan');
      }
      return result.rows[0].id;
    } catch (err) {
      console.error('SongsService.addSong error:', err && (err.stack || err.message || err));
      throw err;
    }
  }

  async getSongById(id) {
    const query = {
      text: 'SELECT id, title, year, performer, genre, duration, album_id FROM songs WHERE id = $1',
      values: [id],
    };
    const result = await this._pool.query(query);

    if (!result.rowCount) {
      throw new NotFoundError('Lagu tidak ditemukan');
    }

    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      year: row.year,
      performer: row.performer,
      genre: row.genre,
      duration: row.duration,
      albumId: row.album_id,
    };
  }

  async editSongById(id, { title, year, performer, genre, duration, albumId }) {
    const query = {
      text: 'UPDATE songs SET title = $1, year = $2, performer = $3, genre = $4, duration = $5, album_id = $6 WHERE id = $7 RETURNING id',
      values: [title, year, performer, genre, duration ?? null, albumId ?? null, id],
    };

    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError('Gagal memperbarui lagu. Id tidak ditemukan');
    }
  }

  async deleteSongById(id) {
    const query = {
      text: 'DELETE FROM songs WHERE id = $1 RETURNING id',
      values: [id],
    };

    const result = await this._pool.query(query);
    if (!result.rowCount) {
      throw new NotFoundError('Lagu gagal dihapus. Id tidak ditemukan');
    }
  }

  async getSongs({ title, performer } = {}) {
    if (!title && !performer) {
      const q = { text: 'SELECT id, title, performer FROM songs' };
      const r = await this._pool.query(q);
      return r.rows;
    }

    const conditions = [];
    const values = [];
    if (title) {
      values.push(`%${title}%`);
      conditions.push(`title ILIKE $${values.length}`);
    }
    if (performer) {
      values.push(`%${performer}%`);
      conditions.push(`performer ILIKE $${values.length}`);
    }

    const text = `SELECT id, title, performer FROM songs WHERE ${conditions.join(' AND ')}`;
    const result = await this._pool.query({ text, values });
    console.log(`SongsService.getSongs filter=${JSON.stringify({ title, performer })} -> ${result.rowCount} rows`);
    return result.rows;
  }

}

module.exports = SongService;
