'use strict';

const findOrCreateModelGenerator = require('mithyautils/lib/findOrCreateModelGenerator');
const trashSchema = require('./models/trash.json');
const TrashMixin = require('./mixins/Trash');
let app, findOrCreateModel;


module.exports = (App, options) => {
    
    app = App;
    findOrCreateModel = findOrCreateModelGenerator(app, options.dataSource);

    let Trash = findOrCreateModel(trashSchema, true);
    require('./models/trash')(Trash, options);
    
    if(options.models){
        for(let model of options.models){
            TrashMixin(app.models[model]);
        }
    }
    else{
        for(let model of app.models()){
            TrashMixin(model);
        }
    }

}