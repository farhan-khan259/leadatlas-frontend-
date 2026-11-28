import { useEffect,useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import { Empty } from './ui';

export default function LeadMap({leads,onOpen}){
  const node=useRef(null),handler=useRef(onOpen);
  handler.current=onOpen;
  const points=leads.filter(l=>Number.isFinite(l.lat)&&Number.isFinite(l.lon));
  useEffect(()=>{
    if(!node.current||!points.length)return undefined;
    const map=L.map(node.current,{scrollWheelZoom:false});
    const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
    tile.addTo(map);
    const layer=L.featureGroup().addTo(map);
    for(const lead of points){
      const marker=L.circleMarker([lead.lat,lead.lon],{radius:7,color:'#fff',fillColor:'#4b6bff',fillOpacity:.9,weight:2}).addTo(layer);
      const node=document.createElement('button');
      node.className='map-popup';node.textContent=lead.name;
      node.addEventListener('click',()=>handler.current(lead));
      marker.bindPopup(node,{autoPan:true});
    }
    map.fitBounds(layer.getBounds().pad(.18),{maxZoom:14,padding:[20,20]});
    const resize=new ResizeObserver(()=>map.invalidateSize());
    resize.observe(node.current);
    return()=>{resize.disconnect();map.remove();};
  },[leads]);
  if(!points.length)return <Empty icon={MapPin} title="No mapped locations" text="These listings did not include coordinates. Their addresses remain available in the table."/>;
  return <><div ref={node} className="lead-map" aria-label="Business locations"/><p className="map-note">{points.length} mapped · {leads.length-points.length} without coordinates</p></>;
}
