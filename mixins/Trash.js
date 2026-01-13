'use strict';
const  {get} = require('lodash')
const {StatusCodes} = require('http-status-codes')
module.exports = (Model, options) => {

    Model.getDeleted = async (filter={}) => {
        return Model.app.models.Trash.find({
            ...filter,
            where:{
                ...filter.where,
                model:Model.name
            }
        })
    }
    Model.remoteMethod(
        'getDeleted',
        {
            description: 'getDeleted',
            accepts: [
                { arg: 'filter', type:'object' }
            ],
            returns: {
                arg: 'response',
                type: 'object',
                root: true,
            },
            http: { path: '/deleted', verb: 'GET' }
        }
    );
    Model.moveToTrash = async (ids, req) => {
        const Trash = Model.app.models.Trash;
        const accessUserId = get(req,'accessToken.userId','neverR3s0lvingId');
        const userInstance = await Model.app.models.user.findById(accessUserId);
        if(!userInstance || !accessUserId){
            return Promise.reject({
                statusCode: StatusCodes.UNAUTHORIZED,
                message: `Unauthorized delete request.`
            })
        }
        let instances = await Model.find({
            where: {
                id: {
                    inq: ids
                }
            }
        });
        for (let instance of instances) {
            await Trash.create({
                created: new Date(),
                model: Model.name,
                instance: instance.toJSON(),
                userId:userInstance.id
            });
        }

        await Model.destroyAll({
            id: {
                inq: ids
            }
        }, req);

        Model.emit('trashed', instances);
        
        return {
            deletedIds: instances.map(instance => instance.id)
        };
    }

    Model.remoteMethod(
        'moveToTrash',
        {
            description: 'moveToTrash',
            accepts: [
                { arg: 'ids', type: ['string'], required: true },
                { arg: 'req', type: 'object', http:{source:'req'} }
            ],
            returns: {
                arg: 'response',
                type: 'object',
                root: true,
            },
            http: { path: '/trash', verb: 'DELETE' }
        }
    );

}