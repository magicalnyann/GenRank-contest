const fs=require('node:fs'), path=require('node:path')
const file='src/components/play/PlayScreen.tsx', dest='public/pc-scenes'
const backup=path.join(__dirname,'original.bak')
const read=p=>fs.readFileSync(p,'utf8')
const original=read(file)
function edit(src){
  const nl=src.includes('\r\n')?'\r\n':'\n'
  let s=src.replaceAll('\r\n','\n')
  if(s.includes('pc-scenes/'))throw Error('Already installed')
  if(s.includes('pointer-events-none fixed inset-0 hidden overflow-hidden bg-game-navy min-[1024px]:block')){
    const before=s
    s=s.replace(/    <>\n      <div\n        aria-hidden="true"\n        className="pointer-events-none fixed inset-0 hidden overflow-hidden bg-game-navy min-\[1024px\]:block"[\s\S]{1,450}?      <\/div>\n    <main\n/,'    <main\n').replace('    </main>\n    </>','    </main>')
    if(s.includes('min-[1024px]:block')||s===before)throw Error('Unexpected blur patch')
  }
  function one(a,b){if(s.split(a).length!==2)throw Error('Unexpected source near '+a);s=s.replace(a,()=>b)}
  one('relative mx-auto grid h-dvh w-full max-w-[540px]', 'relative mx-auto grid h-dvh w-full max-w-[540px] min-[1024px]:max-w-none')
  one('style={{ backgroundImage: `url("${assetUrl(stage.backgroundImage)}")` }}',`style={{
          backgroundImage: 'var(--room)',
          "--portrait": \`url("\${assetUrl(stage.backgroundImage)}")\`,
          "--landscape": \`url("\${assetUrl("/pc-scenes/stage" + stageId + ".webp")}")\`,
        } as import("react").CSSProperties}`)
  one('overflow-hidden bg-cover bg-center"', 'overflow-hidden bg-cover bg-center [--room:var(--portrait)] min-[1024px]:[--room:var(--landscape)]"')
  one('row-start-3 min-w-0 px-3"', 'row-start-3 min-w-0 px-3 min-[1024px]:mx-auto min-[1024px]:w-full min-[1024px]:max-w-[920px] min-[1024px]:max-h-[56dvh] min-[1024px]:overflow-y-auto min-[1024px]:pt-6"')
  return s.replaceAll('\n',nl)
}
const names=Array.from({length:7},(_,i)=>'stage'+(i+1)+'.webp')
if(process.argv.includes('--undo')){
 if(edit(read(backup))!==original) throw Error('PlayScreen changed since install. Keep your edits.')
 fs.copyFileSync(backup,file)
 for(const n of names){const p=path.join(dest,n);if(fs.existsSync(p)&&fs.readFileSync(p).equals(fs.readFileSync(path.join(__dirname,'scenes',n))))fs.unlinkSync(p)}
 fs.unlinkSync(backup)
 console.log('Restored.')
}else{
 const result=edit(original)
 for(const n of names){
  fs.accessSync(path.join(__dirname,'scenes',n))
  if(fs.existsSync(path.join(dest,n)))throw Error('Already exists: '+n)
 }
 fs.mkdirSync(dest,{recursive:true})
 fs.copyFileSync(file,backup,fs.constants.COPYFILE_EXCL)
 for(const n of names)fs.copyFileSync(path.join(__dirname,'scenes',n),path.join(dest,n))
 fs.writeFileSync(file,result)
 console.log('Installed 7 PC backgrounds.')
}
