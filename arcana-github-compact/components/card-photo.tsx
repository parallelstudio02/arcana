// Rotate the view while retaining the original private upload. Swapping the
// image bounds for quarter turns keeps a portrait/landscape photo fully visible.
export default function CardPhoto({photo,rotation=0,alt}: {photo:string;rotation?:number;alt:string}) {
  const quarter=rotation===90 || rotation===270;
  const width=quarter?400:300, height=quarter?300:400;
  return <svg className="card-photo" viewBox="0 0 300 400" role="img" aria-label={alt} focusable="false">
    <image href={`/api/photos/${photo}`} x={-width/2} y={-height/2} width={width} height={height} preserveAspectRatio="xMidYMid meet" transform={`translate(150 200) rotate(${rotation})`}/>
  </svg>;
}
