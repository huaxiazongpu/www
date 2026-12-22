<template>
  <div class="about-page">
    <section class="about-motto" aria-label="华夏总谱题辞">
      <p class="about-motto-kicker">关于华夏总谱</p>
      <h1 class="about-motto-line">
        <span>华夏同根</span>
        <span>总谱同修</span>
        <span>谱籍同开</span>
        <span>众皆共有</span>
      </h1>
      <p class="about-motto-sub">把散在纸上的家谱，整理成能一层层往下看、能查到出处的电子谱。</p>
    </section>

    <section class="card pad about-card">
      <h2>为什么要做电子谱</h2>
      <p>传下来的老谱大多是纸本：一张世系表，几行生卒、配氏子女，最多附一篇像赞。它没有照片，没有影像，也听不到老祖宗自己说过什么——谱上那句「字某某、行几」，都是别人替他记下的。</p>
      <p>新的电子谱应该把这些补上：<strong>照片、影像、自己写的文字、家里人的评价</strong>，都能挂在人名下面，点开就能看。还有一件实在的事：改起来方便。纸谱写错一个字常常要重抄一部，电子版改完重新发布，旧版次还留着，改了什么一目了然。</p>
    </section>

    <section class="card pad about-card">
      <h2>这个站能看什么</h2>
      <ul class="about-list">
        <li><b>按姓氏</b>进入，看一个姓下收录了哪几部谱。</li>
        <li><b>按谱书</b>看卷次目录、修谱年代和原谱出处。</li>
        <li><b>世系图</b>一层层往下展开，层级多了就按分支切换，不会一屏挤满。可看横排世系树，也可看苏式垂珠图。</li>
        <li><b>人物页</b>有生平、自传、照片、影像和他人评价，每个人都能点进去看。</li>
        <li><b>祠堂</b>看堂号、沿革、照片、大事记与新闻。</li>
        <li><b>检索</b>按姓名、字、号或籍贯查，结果直接跳到对应人物。</li>
      </ul>
    </section>

    <section class="card pad about-card">
      <h2>谁在维护、谁可以改</h2>
      <p>修谱从来不是一个人闷头写。沿袭老谱的叫法：一个姓有<b>总协调人</b>（族长、祠董），一部谱有<b>主事人</b>（主修、总修），每个房支有<b>支系维护人</b>（房长、支长），下面还有采录、协修、校阅。本站把这套分工搬到了线上：</p>
      <table class="role-table">
        <tr><th>总协调人</th><td>一个姓一位，统筹该姓下几部谱，不管具体条目。</td></tr>
        <tr><th>主事人</th><td>一部谱一位，定体例、终审全谱、发布新版。</td></tr>
        <tr><th>支系维护人</th><td>每个房支一位，确认本支人名、生卒和亲属关系。</td></tr>
        <tr><th>采录 / 协修</th><td>收集材料、撰写条目，提交草稿。</td></tr>
        <tr><th>校阅</th><td>逐条核对，抓错字和错辈分。</td></tr>
        <tr><th>系统管理员</th><td>管账号、备份和技术发布，不替主事人做内容判断。</td></tr>
      </table>
      <p>注册登录后，也可以自己建祠堂、建谱书，或先给本人、祖先、族人单独建档。核心一条：<strong>能提交不等于能发布</strong>。任何改动都记下谁改的、什么时候改的、改前改后是什么；主事人发布时生成新版本，旧版本保留，随时能回溯。</p>
    </section>

    <section class="card pad about-card">
      <h2>隐私怎么算</h2>
      <p>谱里的数据不能一刀切。在世人物的住址、联系方式、身份号码一律不公开；故去很久的人，姓名、生卒、亲属关系和原谱出处是谱的核心，应当能查。条目分公开、登录后可见、族人可见、仅维护者可见四档，字段再单独过一遍敏感信息。需要授权才能看的内容不会出现在公开页。</p>
    </section>

    <section class="card pad about-card">
      <h2>代码公开、私有部署与数据同步</h2>
      <p>整套程序是公开的，任何一支族人都可以把它取下来，在自己的服务器上搭一个<strong>私有祠堂网站</strong>：本支的资料存在自己手里，谁能看、谁能改，由本族自己定。公开站与私有站之间还可以同步数据，两边互不替代。</p>

      <a class="repo-banner" href="https://github.com/huaxiazongpu" target="_blank" rel="noopener">
        <span class="repo-seal">源</span>
        <span class="repo-info"><b>github.com/huaxiazongpu</b><small>华夏总谱 · 源代码仓库（公开）</small></span>
        <span class="repo-go">查看仓库 ↗</span>
      </a>

      <div class="open-points">
        <div class="open-point"><span class="open-num">1</span><h3>代码公开</h3><p>录入端、展示站、构建脚本和数据格式都在仓库里，可以自己审、自己改、自己部署。</p></div>
        <div class="open-point"><span class="open-num">2</span><h3>私有部署</h3><p>一套站点跑在自家服务器或内网，数据不上传公开站，访问权限也由本族掌握。</p></div>
        <div class="open-point"><span class="open-num">3</span><h3>数据同步</h3><p>只是<strong>数据备份</strong>：搬的是谱的数据，不是账号、权限和审核流程，两边各自独立。</p></div>
      </div>

      <div class="sync-box">
        <h3>数据同步可以往两个方向走</h3>
        <div class="sync-diagram">
          <div class="sync-node"><span class="sync-node-mark">私</span><b>私有祠堂网站</b><small>本支自己部署</small></div>
          <div class="sync-flows">
            <div class="sync-flow"><span class="ar-h">→</span><span class="ar-v">↓</span><span>在自己的私有祠堂更新之后，把数据同步到 huaxiazongpu</span></div>
            <div class="sync-flow"><span class="ar-h">←</span><span class="ar-v">↑</span><span>把 huaxiazongpu 上的分支数据克隆到自己的私有祠堂</span></div>
          </div>
          <div class="sync-node"><span class="sync-node-mark">公</span><b>huaxiazongpu</b><small>公开的谱库</small></div>
        </div>
        <p class="sync-note">同步只做数据层面的备份与搬运：按分支导出、导入，公开站不会因为私有站的改动而自动改写，私有站也不会被公开站覆盖。谁的资料谁维护，同步只是多留一份。</p>
      </div>
    </section>

    <section class="card pad about-card">
      <h2>数据共享：一套接口、几台服务器</h2>
      <p>谱不该锁在某一个网站上。公开站提供只读接口，<strong>不用注册、不用申请密钥</strong>，一个 GET 就能取走一个人的条目，或者一支的世系。写个小工具、做个查询页都够用。</p>

      <table class="api-table">
        <tr><th>GET /api/public/surnames<em>姓氏</em></th><td>姓氏清单，各姓下有几部已发布谱。</td></tr>
        <tr><th>GET /api/public/genealogies/{id}<em>谱书</em></th><td>卷次目录、修谱年代、版本号、原谱出处。</td></tr>
        <tr><th>GET /api/public/genealogies/{id}/lineage?depth=3<em>世系</em></th><td>一支的世系，默认 3 层，和展示页的分支视图对应。</td></tr>
        <tr><th>GET /api/public/persons/{id}<em>人物</em></th><td>姓名、字、生卒、籍贯、亲属、照片、出处卷页。</td></tr>
        <tr><th>GET /api/public/search?q=廷芳<em>检索</em></th><td>按姓名、字、号查，返回人物 id 和所属谱书。</td></tr>
        <tr><th>GET /api/public/halls<em>祠堂</em></th><td>已公开祠堂清单，以及堂号、所在和封面。</td></tr>
      </table>

      <pre class="code-sample"><span class="c-req">GET</span> /api/public/persons/p-mxy4yv5m-6983-000000000001

{
  <span class="c-key">"code"</span>: <span class="c-str">"OK"</span>,
  <span class="c-key">"person"</span>: {
    <span class="c-key">"id"</span>: <span class="c-str">"p-mxy4yv5m-6983-000000000001"</span>,
    <span class="c-key">"name"</span>: <span class="c-str">"李德厚"</span>,
    <span class="c-key">"birth_year"</span>: 1860,
    <span class="c-key">"genealogy_id"</span>: <span class="c-str">"g-mxy4yv5m-6983"</span>
  },
  <span class="c-key">"children"</span>: [
    { <span class="c-key">"id"</span>: <span class="c-str">"p-mxy4yv5m-6983-000000000002"</span>, <span class="c-key">"name"</span>: <span class="c-str">"李长庚"</span> }
  ]
}</pre>

      <div class="rate-points">
        <div class="open-point"><span class="open-num">1</span><h3>不用登录</h3><p>公开接口只出已发布、并且标为公开的谱、人物和祠堂。</p></div>
        <div class="open-point"><span class="open-num">2</span><h3>字段有白名单</h3><p>认领人、管理员、贡献者等内部字段不会出现在公开响应里。</p></div>
        <div class="open-point"><span class="open-num">3</span><h3>世系可下钻</h3><p>带上 <code>root</code> 和 <code>depth</code>，按分支取有限世代，不必一次拉整部谱。</p></div>
        <div class="open-point"><span class="open-num">4</span><h3>检索直达人物</h3><p>按姓名、字号、籍贯、行第查，结果带人物 id 和所属谱书。</p></div>
      </div>

      <h3 class="sub-h3">可以有好几台共享服务器</h3>
      <p>一支族人自己部署一套，就是一台共享服务器。同一份数据在哪台节点上 id 一样、格式一样，换服务器不用改代码；哪台宕了，换下一台接着取。</p>

      <table class="node-table">
        <thead><tr><th>节点</th><th>覆盖</th><th>接口地址</th><th>版本</th></tr></thead>
        <tbody>
          <tr><td><span class="node-dot"></span>主节点</td><td>全部已发布谱</td><td class="addr">share.huaxiazongpu.net</td><td>公开谱库</td></tr>
          <tr><td><span class="node-dot"></span>本支节点</td><td>本支已发布谱</td><td class="addr">本族自己的服务器</td><td>私有部署</td></tr>
        </tbody>
      </table>
      <p>节点各自发布、各自维护。公开站与私有站可以各自停在不同版本，靠同步补齐。</p>

      <h3 class="sub-h3">同步服务器只对版本，不存全量</h3>
      <p>节点之间不互相直连，都只跟同步服务器打交道：上线时报一次自己的版本，落后就领差异，不搬全量。</p>

      <div class="share-arch">
        <div class="share-cluster">
          <span>本支节点<br>各自维护</span>
          <span>其他支系节点<br>各自维护</span>
          <span>公开主节点<br>已发布谱</span>
        </div>
        <div class="share-link">↓ 上报版本 · 领取差异</div>
        <div class="share-hub"><b>同步服务器</b><small>记录每个节点的版本，只传差异；不搬账号、权限和审核流程</small></div>
      </div>

      <p style="margin:14px 0 14px">同步搬的只有谱的数据：人物、世系、媒体索引。账号、权限、审核状态不跟着走。一台节点下线，数据还留在别的节点上，不会只剩一份。</p>

      <div class="about-note">接口只出公开档。登录后可见、族人可见、仅维护者可见的条目不在共享范围，在世人的住址、联系方式、身份号码一律不进响应。</div>
    </section>

    <section class="card pad about-card">
      <h2>关于本站</h2>
      <p class="about-note">公开页展示已经发布的谱书、人物和祠堂。注册登录后可以录入、维护自己的资料，核对后再发布。发现条目有误，请到录入端提交更正，公开页不直接改谱。</p>
    </section>
  </div>
</template>
