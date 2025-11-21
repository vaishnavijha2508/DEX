node -e "require('./dist/db').migrate().then(()=>console.log('migrations done')).catch(e=>{console.error(e);process.exit(1)})"
