import { useRef } from 'react'
import { type Chat } from './data'
import { asset, Icon, Row, SectionTitle } from './scene'

const prompts=[
  {icon:'workouts',first:'Plan a',second:'Workout',text:'Create a 4-day workout split for me'},
  {icon:'nutrition',first:'Improve',second:'Nutrition',text:'How much protein should I eat daily?'},
  {icon:'progress',first:'Analyze',second:'Progress',text:'Analyze my progress and give feedback'},
  {icon:'moon',first:'Optimize',second:'Recovery',text:'How can I improve my sleep?'},
] as const
export function Alfred({name,chats,prompt,setPrompt,send,chat,openChat,back,history,info,demo}:{
  name:string;chats:Chat[];prompt:string;setPrompt:(value:string)=>void;send:()=>void;chat?:Chat;
  openChat:(id:string)=>void;back:()=>void;history:()=>void;info:(title:string,text:string)=>void;demo:boolean
}) {
  const input=useRef<HTMLInputElement>(null)
  const choose=(value:string)=>{setPrompt(value);input.current?.focus()}
  return <div className="alfred screen wide">
    <header className="alfred-heading"><h1>Alfred</h1><p>{demo?'Your Personal AI Assistant':'On-device journal summaries'}</p></header>
    {chat ? <section className="panel conversation">
      <button className="text-button" onClick={back}><Icon name="left" size={16}/>Back to Alfred</button><h2>{chat.prompt}</h2>
      <small>{demo?'Demo chat · Local response':'Local response · AI offline'}</small><p>{chat.response}</p>
    </section> : <>
      <div className="greeting">
        <img src={asset('alfred.webp')} alt=""/>
        <h2>Hi{name?' '+name:''},</h2><p>I’m Alfred. How can I help you today?</p>
      </div>
      <div className="grid alfred-actions">{prompts.map(({icon,first,second,text})=><button key={text} className="panel" onClick={()=>choose(text)}><Icon name={icon} size={24}/><span>{first}<br/>{second}</span></button>)}</div>
      <section className="panel list prompts"><SectionTitle title="Try Asking" icon="alfred"/>
        {prompts.map(({icon,text})=><Row key={text} icon={icon==='progress'?'trend':icon} label={`“${text}”`} arrow onClick={()=>choose(text)}/>)}
      </section>
      <section className="panel list chats"><SectionTitle title="Recent Chats" icon="chat" action="View All" onClick={history}/>
        {chats.length?chats.slice(0,3).map(item=><Row key={item.id} icon="chat" label={item.prompt} description={item.time} arrow onClick={()=>openChat(item.id)}/>):<p className="empty">No conversations yet.</p>}
      </section>
    </>}
    <form className="panel composer" onSubmit={event=>{event.preventDefault();if(prompt.trim())send()}}>
      <div className="composer-input"><button type="button" className="composer-plus" aria-label="Add a prompt" onClick={()=>choose('Summarize my logs for today')}><Icon name="plus" size={17}/></button>
        <input ref={input} value={prompt} maxLength={500} onChange={event=>setPrompt(event.target.value)} aria-label="Ask Alfred" placeholder="Ask Alfred anything…"/>
        <button type="button" aria-label="Microphone" onClick={()=>info('Microphone','Voice input is unavailable in this build. You can use your keyboard’s dictation if supported.')}><Icon name="mic" size={18}/></button>
      </div><button className="send" type="submit" aria-label="Send message" disabled={!prompt.trim()}><Icon name="send" size={17}/></button>
    </form>
  </div>
}
