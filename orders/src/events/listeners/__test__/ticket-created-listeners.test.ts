import { Message } from 'node-nats-streaming'
import mongoose from 'mongoose'
import { TicketCreatedEvent } from '@mshebltickets/common'
import { it, expect, jest } from '@jest/globals';
import { TicketCreatedListener } from '../ticket-created-listeners'
import { natsWrapper } from '../../../nats-wrapper'
import { Ticket } from '../../../models/ticket'

const setup = async () => {
    const listener = new TicketCreatedListener(natsWrapper.client)
    
    const data: TicketCreatedEvent['data'] = {
        version: 0,
        id: new mongoose.Types.ObjectId().toHexString(),
        title: 'setup',
        price: 10,
        userId: new mongoose.Types.ObjectId().toHexString(),
    }

    // @ts-ignore
    const msg: Message = {
        ack: jest.fn()
    }

    return { listener, data, msg } ;
}


it('create and saves a ticket', async () => {
    const { listener, data, msg } = await setup();


    await listener.onMessage(data, msg);

    const ticket = await Ticket.findById(data.id);

    expect(ticket?.id).toBeDefined()
    expect(ticket?.title).toEqual(data.title);
    expect(ticket?.price).toEqual(data.price)
});

it('ack the message', async () => {
    const { data, listener, msg } = await setup();
    

    await listener.onMessage(data, msg);

    expect(msg.ack).toHaveBeenCalled();
});