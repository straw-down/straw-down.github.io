// 联系表单，经 Web3Forms 发到站长收件箱。KEY 是公开的投递钥匙，不是密码
(function(){
  const KEY='3d1c5079-d176-4743-9a92-bd0934798080',form=document.getElementById('contact'),out=document.getElementById('sent'),b=form.querySelector('button');
  form.addEventListener('submit',e=>{
    e.preventDefault();if(b.disabled)return;
    const m=form.elements.message;if(!m.value.trim()){out.textContent='Please write a message first.';m.focus();return}
    const d={access_key:KEY,subject:'Message from '+form.dataset.site,from_name:form.dataset.site};
    new FormData(form).forEach((v,k)=>{if(String(v).trim())d[k]=v});
    b.disabled=true;out.textContent='Sending…';
    fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(d)})
      .then(r=>r.json().then(j=>{if(!r.ok||!j.success)throw 0})).then(()=>{form.reset();out.textContent='Thank you. Your message was sent.'},()=>{out.textContent='That didn’t go through. Your message is still here, so please try again in a few minutes.'}).then(()=>{b.disabled=false});
  });
})();
