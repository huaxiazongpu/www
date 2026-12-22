<template>
  <div>
    <div class="page-head">
      <h1>开始修谱</h1>
    </div>
    <p class="muted">祠堂、谱书、人物都可以分开建。每个人是一份独立档案：本人、祖先、族人的资料，都可以由你来写。</p>
    <div class="cards">
      <div class="card pad">
        <h3>新建祠堂</h3>
        <p>写下祠堂名称、堂号、所在和说明，再补照片与影像。</p>
        <router-link to="/halls/new" class="btn">新建祠堂</router-link>
      </div>
      <div class="card pad">
        <h3>新建总谱</h3>
        <p>写下姓氏和谱名，再录入族人、挂父子关系。</p>
        <router-link to="/genealogies/new" class="btn">新建谱书</router-link>
      </div>
      <div class="card pad">
        <h3>添加人物</h3>
        <p>先给本人或祖先建档。照片、影像、生平都可以代写，以后再挂进谱书。</p>
        <router-link to="/people/new" class="btn">添加人物</router-link>
      </div>
    </div>
    <div class="hero-actions" style="margin-top: 22px">
      <router-link to="/halls" class="btn ghost">我的祠堂</router-link>
      <router-link to="/people" class="btn ghost">我的人物</router-link>
      <router-link to="/genealogies" class="btn ghost">我的谱书</router-link>
    </div>
  </div>
</template>
