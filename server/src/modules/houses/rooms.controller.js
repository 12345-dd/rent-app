import * as roomsService from './rooms.service.js';

export async function create(req, res) {
  res.status(201).json({ success: true, data: await roomsService.createRoom(req.body) });
}

export async function update(req, res) {
  res.json({ success: true, data: await roomsService.updateRoom(req.params.id, req.body) });
}
