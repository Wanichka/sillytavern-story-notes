const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('only loaded chats can save, reads never restore browser data', () => {
    const source = fs.readFileSync(path.join(__dirname, '../index.js'), 'utf8')
        .replace(/import\s*\{[\s\S]*?\}\s*from\s*'[^']+';/g, '');
    let saves = 0;
    const context = { chatId:'a', chat:[], chatMetadata:{}, saveMetadata(){ saves++; } };
    const storage = [];
    const api = {
        setTimeout(){}, console:{warn(){}, error(){}},
        window:{SillyTavern:{getContext:()=>context}},
        localStorage:{
            getItem(k){ storage.push(k); return null; },
            setItem(k){ storage.push(k); }, removeItem(k){ storage.push(k); },
        },
    };
    vm.runInNewContext(source,api);
    const value = [{id:'x', text:'Example'}];
    const count = () => Object.keys(api.getNotes()).length;
    assert.equal(count(),0);
    assert.equal(api.saveNotes(value),false);
    assert.equal(api.clearNotes(),false);
    assert.equal(saves,0);
    assert.deepEqual(context.chatMetadata,{});
    context.chat=[{mes:'ready'}];
    assert.equal(count(),0);
    assert.equal(api.saveNotes(value),true);
    assert.equal(saves,1);
    const previous=JSON.stringify(context.chatMetadata);
    context.chatId='b';
    context.chatMetadata={};
    assert.equal(count(),0);
    context.chatId='a';
    context.chatMetadata=JSON.parse(previous);
    assert.equal(count(),1);
    assert.equal(JSON.stringify(context.chatMetadata),previous);
    assert.equal(saves,1);
    context.chat=[];
    assert.equal(api.clearNotes(),false);
    assert.equal(JSON.stringify(context.chatMetadata),previous);
    context.chat=[{mes:'ready'}];
    assert.equal(api.clearNotes(),true);
    assert.equal(count(),0);
    assert.equal(saves,2);
    assert.deepEqual(storage.filter(k=>k.startsWith('story_notes_v1')),[]);
});
