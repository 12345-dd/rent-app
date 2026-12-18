import * as housesService from './houses.service.js';
import * as roomsService from './rooms.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function list(_req, res) {
  res.json({ success: true, data: await housesService.listHouses() });
}

export async function get(req, res) {
  res.json({ success: true, data: await housesService.getHouse(req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ success: true, data: await housesService.createHouse(req.body) });
}

export async function update(req, res) {
  res.json({ success: true, data: await housesService.updateHouse(req.params.id, req.body) });
}

export async function remove(req, res) {
  res.json({ success: true, data: await housesService.deleteHouse(req.params.id) });
}

export async function listRooms(req, res) {
  res.json({ success: true, data: await roomsService.listRoomsByHouse(req.params.id) });
}
