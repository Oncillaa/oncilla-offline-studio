import {deflateRawSync} from 'node:zlib';

const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let n=i;
  for(let bit=0;bit<8;bit++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});
function crc32(data) {
  let crc=0xffffffff;
  for(const byte of data) crc=crcTable[(crc^byte)&255]^(crc>>>8);
  return (crc^0xffffffff)>>>0;
}
const utf8=0x800, deflate=8, version=20, dosDate=((2026-1980)<<9)|(1<<5)|1;
export function makeZip(files) {
  if(files.size>65535) throw new Error('Too many files to make a portable archive.');
  const local=[], central=[];
  let offset=0, typePlatform=0x033f;
  for(const [name,data] of [...files].sort(([a],[b])=>a<b?-1:a>b?1:0)) {
    const file=Buffer.from(name,'utf8'), packed=deflateRawSync(data,{level:9}), checksum=crc32(data);
    if(file.length>65535||offset+packed.length>0xffffffff) throw new Error('ZIP64 is not supported.');
    const header=Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50,0); header.writeUInt16LE(version,4);
    header.writeUInt16LE(utf8,6); header.writeUInt16LE(deflate,8); header.writeUInt16LE(dosDate,12);
    header.writeUInt32LE(checksum,14); header.writeUInt32LE(packed.length,18);
    header.writeUInt32LE(data.length,22); header.writeUInt16LE(file.length,26);
    local.push(header,file,packed);

    const index=Buffer.alloc(46);
    index.writeUInt32LE(0x02014b50,0); index.writeUInt16LE(typePlatform,4);
    index.writeUInt16LE(version,6); index.writeUInt16LE(utf8,8);
    index.writeUInt16LE(deflate,10); index.writeUInt16LE(dosDate,14);
    index.writeUInt32LE(checksum,16); index.writeUInt32LE(packed.length,20);
    index.writeUInt32LE(data.length,24); index.writeUInt16LE(file.length,28);
    index.writeUInt32LE((0o100644<<16)>>>0,38); index.writeUInt32LE(offset,42);
    central.push(index,file);
    offset+=header.length+file.length+packed.length;
  }
  const bytes=central.reduce((total,x)=>total+x.length,0);
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0); end.writeUInt16LE(files.size,8); end.writeUInt16LE(files.size,10);
  end.writeUInt32LE(bytes,12); end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,...central,end]);
}
