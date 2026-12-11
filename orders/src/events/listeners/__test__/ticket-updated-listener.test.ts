import { it, expect, jest } from '@jest/globals';
import { TicketUpdatedListener } from '../ticket-updated-listener';
import { natsWrapper } from '../../../nats-wrapper';
import { Ticket } from '../../../models/ticket';
import mongoose from 'mongoose';
import { TicketUpdatedEvent } from '@mshebltickets/common';
import { Message } from 'node-nats-streaming';

const setup = async () => {
	const listener = new TicketUpdatedListener(natsWrapper.client);

	const ticket = Ticket.build({
		id: new mongoose.Types.ObjectId().toHexString(),
		price: 20,
		title: 'aaa',
	});

	await ticket.save();

	const data: TicketUpdatedEvent['data'] = {
		id: ticket.id,
		price: 444,
		title: 'new update ticket',
		userId: 'aafaa',
		version: ticket.version + 1,
	};

	// @ts-ignore
	const msg: Message = {
		ack: jest.fn(),
	};

	return { msg, data, ticket, listener };
};

it('finds, updates, and saves a ticket', async () => {
	const { msg, data, ticket, listener } = await setup();

	await listener.onMessage(data, msg);

	const updatedTicket = await Ticket.findById(ticket.id);

	expect(updatedTicket!.title).toEqual(data.title);
	expect(updatedTicket!.price).toEqual(data.price);
	expect(updatedTicket!.version).toEqual(data.version);
});

it('ack the message', async () => {
	const { msg, data, listener } = await setup();

	await listener.onMessage(data, msg);

	expect(msg.ack).toHaveBeenCalled();
});

it('does not call ack if the event has a skipped version number', async () => {
	const { msg, data, listener } = await setup();

	data.version = 25;
	try {
		await listener.onMessage(data, msg);
	} catch (error) {}

	expect(msg.ack).not.toHaveBeenCalled();
});
