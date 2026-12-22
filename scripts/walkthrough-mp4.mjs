const u16=(...values)=>{const bytes=new Uint8Array(values.length*2),v=new DataView(bytes.buffer);values.forEach((n,i)=>v.setUint16(i*2,n));return bytes}
const u32=(...values)=>{const bytes=new Uint8Array(values.length*4),v=new DataView(bytes.buffer);values.forEach((n,i)=>v.setUint32(i*4,n));return bytes}
const ascii=text=>new TextEncoder().encode(text)
const zero=n=>new Uint8Array(n)
const join=(...parts)=>{const out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));let offset=0;for(const b of parts){out.set(b,offset);offset+=b.length}return out}
const box=(type,...parts)=>join(u32(8+parts.reduce((n,p)=>n+p.length,0)),ascii(type),...parts)
const full=(type,flags,...parts)=>box(type,u32(flags),...parts)
const matrix=u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000)
export function muxMp4(samples,avc,width,height,fps){
 const duration=samples.length
 const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'))
 const mdat=join(u32(8+samples.reduce((n,s)=>n+s.data.length,0)),ascii('mdat'))
 const mvhd=full('mvhd',0,u32(0,0,fps,duration,0x10000),u16(0x100),zero(10),matrix,zero(24),u32(2))
 const tkhd=full('tkhd',7,u32(0,0,1,0,duration),zero(8),u16(0,0,0,0),matrix,u32(width<<16,height<<16))
 const mdhd=full('mdhd',0,u32(0,0,fps,duration),u16(0x55c4,0))
 const hdlr=full('hdlr',0,u32(0),ascii('vide'),zero(12),ascii('VideoHandler\0'))
 const avc1=box('avc1',zero(6),u16(1),zero(16),u16(width,height),u32(0x480000,0x480000,0),u16(1),zero(32),u16(24,0xffff),box('avcC',avc))
 const stsd=full('stsd',0,u32(1),avc1)
 const stts=full('stts',0,u32(1,samples.length,1))
 const stsc=full('stsc',0,u32(1,1,samples.length,1))
 const stsz=full('stsz',0,u32(0,samples.length,...samples.map(s=>s.data.length)))
 const stco=full('stco',0,u32(1,ftyp.length+mdat.length))
 const keys=samples.flatMap((s,i)=>s.key?[i+1]:[])
 const stss=full('stss',0,u32(keys.length,...keys))
 const stbl=box('stbl',stsd,stts,stsc,stsz,stco,stss)
 const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)))
 const minf=box('minf',full('vmhd',1,zero(8)),dinf,stbl)
 const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)))
 return new Blob([ftyp,mdat,...samples.map(s=>s.data),moov],{type:'video/mp4'})
}
