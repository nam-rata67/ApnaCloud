export async function api(url,{method='GET',body,...rest}={}){
 const isForm=body instanceof FormData;
 const headers={'X-ApnaCloud-Request':'1',...(isForm||body===undefined?{}:{'Content-Type':'application/json'})};
 const response=await fetch('/api'+url,{credentials:'same-origin',method,headers,body:body===undefined?undefined:isForm?body:JSON.stringify(body),...rest});
 let data;try{data=await response.json()}catch{throw new Error('Server unavailable. Check the ApnaCloud server and MongoDB.')}
 if(!response.ok)throw Object.assign(new Error(data.error||'Request failed'),{status:response.status});
 return data;
}
export const bytes=n=>{n=Number(n)||0;if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';if(n<1073741824)return (n/1048576).toFixed(1)+' MB';return (n/1073741824).toFixed(2)+' GB'};
export const dateLabel=x=>x?new Date(x).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—';
