'use strict';

const moment=require("moment");
const {get} =  require('lodash')
const {StatusCodes} =  require('http-status-codes')

module.exports = function (Trash) {

    Trash.restore = async (ids) => {
        let trashes = await Trash.find({
            where: {
                id: {
                    inq: ids
                }
            }
        });

        let restored = [], failed = [];
        for (let trash of trashes) {
            const Model = Trash.app.models[trash.model];
            try {
                if (typeof Model.canRestore === 'function') {
                    await Model.canRestore(trash.instance);
                }
                let restore = await Model.create(trash.instance);
                restored.push(restore);
                
                await Trash.destroyById(trash.id);

            } catch (error) {
                failed.push({
                    id: trash.id,
                    error
                });
            }
        }
        return {
            restored,
            failed
        }
    }


    Trash.remoteMethod(
        'restore',
        {
            description: 'restore',
            accepts: [
                { arg: 'ids', type: ['string'], required: true }
            ],
            returns: {
                arg: 'response',
                type: 'object',
                root: true,
            },
            http: { path: '/restore', verb: 'POST' }
        }
    );

    Trash.restoreFromRange = async (startDate, endDate = new Date(), req) => {
        const accessUserId = get(req,'accessToken.userId','neverR3s0lvingId');
        const userInstance = await Trash.app.models.user.findById(accessUserId);
        if( !userInstance || !accessUserId){
            return Promise.reject({
                statusCode: StatusCodes.UNAUTHORIZED,
                message: `Unauthorized delete request.`
            })
        }
        const startMoment = moment(startDate);
        const endMoment = moment(endDate);
        if(!startMoment.isValid() || !endMoment.isValid()){
            return Promise.reject({
              statusCode: BAD_REQUEST,
              message: `Invalid start or end date.`
            })
        }
        let trashes = await Trash.find({
            where: {
                and:[
                    {
                        created:{
                            gte: startMoment.toDate()
                        }
                    },
                    {
                        created:{
                            lte: endMoment.toDate()
                        }
                    }
                ]
            }
        });

        let restored = [], failed = [];
        for (let trash of trashes) {
            const Model = Trash.app.models[trash.model];
            try {
                if (typeof Model.canRestore === 'function') {
                    await Model.canRestore(trash.instance);
                }
                let restore = await Model.create(trash.instance);
                restored.push(restore);
                
                await Trash.destroyById(trash.id);

            } catch (error) {
                failed.push({
                    id: trash.id,
                    error
                });
            }
        }
        return {
            restored,
            failed
        }
    }


    Trash.remoteMethod(
        'restoreFromRange',
        {
            description: 'restoreFromRange',
            accepts: [
                { arg: 'startDate', type: 'date', required: true },
                { arg: 'endDate', type: 'date', required: false },
                { arg: 'req', type: 'object', http:{source:'req'} }
            ],
            returns: {
                arg: 'response',
                type: 'object',
                root: true,
            },
            http: { path: '/restore-range', verb: 'POST' }
        }
    );
};
