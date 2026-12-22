// Fractional-year solar approximation. Civil time is fixed to China Standard Time.
export function solarPosition(date:string,time:string){
  const stamp=Date.parse(date+'T00:00:00Z')
  const year=new Date(stamp).getUTCFullYear()
  const day=(stamp-Date.UTC(year,0,1))/86400000+1
  const [h,m]=time.split(':').map(Number)
  const rad=Math.PI/180
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000
  const g=2*Math.PI/days*(day-1+(h+m/60-12)/24)
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g))
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
  const hour=(h*15+m/4+eq/4+118.66572-120-180)*rad
  const lat=30.07884*rad
  const east=-Math.cos(dec)*Math.sin(hour)
  const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(hour)
  const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour)
  return {direction:[east,up,-north] as [number,number,number],altitude:Math.asin(up)/rad,azimuth:(Math.atan2(east,north)/rad+360)%360}
}