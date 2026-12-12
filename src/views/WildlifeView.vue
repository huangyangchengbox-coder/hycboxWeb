<template>
  <div class="wild" :class="{ 'zoo-mode': zooMode }">
    <canvas ref="canvasRef" class="wild-canvas" v-show="!zooMode && section !== 'snakes'"></canvas>
    <canvas ref="zooCanvasRef" class="wild-canvas" v-show="zooMode"></canvas>
    <iframe
      v-if="section === 'snakes'"
      class="snake-compare-frame"
      :class="{ 'with-dossier': snakeDossierOpen }"
      :src="snakeCompareUrl"
      title="蛇类大集合 · 10 种蛇 3D 总览"
      allow="fullscreen"
    />
    <WorldMenu>
      <button v-if="section === 'snakes'" type="button" class="wm-link ghost" @click="snakeDossierOpen = !snakeDossierOpen">{{ snakeDossierOpen ? '全屏对比' : '看全部蛇图鉴' }}</button>
      <button v-if="zooMode" type="button" class="wm-link ghost" @click="showZooOverview">看全园区</button>
      <button v-else type="button" class="wm-link ghost" @click="openSection('world')">{{ section === 'world' ? '重置地球' : '返回地球' }}</button>
      <button v-if="returnTo" type="button" class="wm-link ghost" @click="backToRegion">← 返回{{ regionName(returnTo) }}</button>
      <button type="button" class="wm-link ghost" @click="toggleRoam">{{ freeRoam ? '退出漫游' : '自由漫游' }}</button>
      <button type="button" class="wm-link ghost" @click="toggleMotion">{{ reduced ? '恢复动效' : '减少动效' }}</button>
    </WorldMenu>

    <header class="wild-top" v-if="section !== 'snakes'">
      <div>
        <div class="kicker">WILDLIFE WORLD</div>
        <h1>{{ title }}</h1>
      </div>
      <p>{{ subtitle }}</p>
      <div class="stats">
        <span>{{ habitats.length }} 个地理区域</span>
        <span>{{ animals.length }} 种动物 · {{ plants.length }} 种植物</span>
        <span>示意图，非摄影</span>
      </div>
    </header>

    <select class="section-select" :value="section" @change="openSection($event.target.value)">
      <option v-for="item in navSections" :key="item.id" :value="item.id">{{ item.name }}</option>
    </select>

    <nav class="wild-nav" v-if="section !== 'snakes'">
      <div class="nav-group-label">🌍 七大洲</div>
      <button
        v-for="item in continents"
        :key="item.id"
        type="button"
        class="nav-item"
        :class="{ active: section === 'habitats' && view === item.id }"
        @click="openHabitat(item.id)"
      >
        <span class="nav-en">{{ item.en }}</span>
        <span class="nav-zh">{{ item.emoji }} {{ item.name }}</span>
      </button>
      <div class="nav-group-label">🌊 四大洋</div>
      <button
        v-for="item in oceans"
        :key="item.id"
        type="button"
        class="nav-item"
        :class="{ active: section === 'habitats' && view === item.id }"
        @click="openHabitat(item.id)"
      >
        <span class="nav-en">{{ item.en }}</span>
        <span class="nav-zh">{{ item.emoji }} {{ item.name }}</span>
      </button>
      <div class="nav-group-label">📖 图鉴</div>
      <button type="button" class="nav-item" :class="{ active: section === 'animals' }" @click="openSection('animals')">
        <span class="nav-en">ANIMALS</span><span class="nav-zh">🐾 动物百科</span>
      </button>
      <button type="button" class="nav-item" :class="{ active: section === 'plants' }" @click="openSection('plants')">
        <span class="nav-en">PLANTS</span><span class="nav-zh">🌿 植物图鉴</span>
      </button>
      <router-link class="nav-item" to="/insectworld">
        <span class="nav-en">INSECTS</span><span class="nav-zh">🐞 昆虫世界</span>
      </router-link>
    </nav>

    <!-- 底栏：区域切换已由左侧导航承担，这里换成当前园区动物的循环滚动带 -->
    <nav v-if="zooMode" class="zoo-marquee" aria-label="园区动物">
      <div
        class="zoo-track"
        :class="{ paused: reduced }"
        :style="{ '--dur': marqueeDuration + 's' }"
      >
        <button
          v-for="(item, i) in marqueeAnimals"
          :key="item.id + '-' + i"
          type="button"
          class="zoo-chip"
          :title="item.name"
          @click="openAnimal(item)"
        >
          <span class="chip-emoji" aria-hidden="true">{{ animalEmoji(item) }}</span>{{ item.name }}
        </button>
      </div>
    </nav>

    <!-- 园区内场景分类：只显示某一类展品，便于对照观察 -->
    <nav v-if="zooMode" class="scene-filter" aria-label="场景分类">
      <span class="sf-name">场景</span>
      <button
        v-for="item in sceneFilters"
        :key="item.id"
        type="button"
        class="sf-btn"
        :class="{ on: sceneFilter === item.id }"
        @click="setSceneFilter(item.id)"
      >{{ item.name }}</button>
    </nav>

    <div class="zoo-toast" :class="{ on: !!zooToast }">{{ zooToast }}</div>

    <!-- 洲/洋名只保留在左上导航；地球上的 pin 只在园区模式显示动物名 -->
    <div v-if="zooMode" class="wild-labels">
      <button
        v-for="lab in labels"
        :key="lab.id"
        type="button"
        class="pin"
        :class="{ selected: lab.selected }"
        :style="{ transform: `translate(${lab.x}px, ${lab.y}px)` }"
        @click.stop="onLabel(lab)"
      >
        {{ lab.name }}
      </button>
    </div>

    <aside v-if="showDossier && moduleSection && !dossierCollapsed" class="dossier">
      <button type="button" class="dossier-toggle" @click="dossierCollapsed = true" aria-label="收起信息面板">›</button>
      <template v-if="section === 'migration'">
        <div class="en">MIGRATION</div>
        <h2>三条路线</h2>
        <p>拖动月份，光点沿路线移动。较短的路线在地球上被放大，方便看见走向，不是精确航迹。</p>
        <button
          v-for="item in migrations"
          :key="item.id"
          type="button"
          class="chain"
          :class="{ on: migrationFocus === item.id }"
          @click="migrationFocus = item.id"
        >
          <strong>{{ item.name }}</strong>
          <span>{{ item.months }}</span>
          <em>{{ item.summary }} {{ item.risk }}</em>
        </button>
      </template>
      <template v-else-if="section === 'snakes'">
        <div class="en">SNAKES</div>
        <h2>蛇族图鉴</h2>
        <p>形态是参数化示意，不是照片，也不能当野外鉴定。本页不教如何靠近或捕捉蛇。</p>
        <router-link class="solid link-btn" to="/snakeall">蛇类大集合 · 10 种蛇 3D 总览 →</router-link>
        <div class="chips">
          <button v-for="item in snakeTabs" :key="item.id" type="button" class="chip-btn" :class="{ on: snakeTab === item.id }" @click="snakeTab = item.id">{{ item.name }}</button>
        </div>
        <template v-if="snakeTab === 'atlas'">
          <h2>{{ currentSnake.name }}</h2>
          <div class="latin">{{ currentSnake.scientificName }}</div>
          <figure v-if="animalRef(currentSnake.id)" class="ref-shot">
            <img
              :src="animalRef(currentSnake.id).src"
              :alt="currentSnake.name + ' 实拍参考图'"
              width="320"
              height="240"
            />
            <figcaption>实拍参考：{{ animalRef(currentSnake.id).credit }}</figcaption>
          </figure>
          <p class="warn">上方是实拍照片，仅作形态对照；右侧 3D 模型是参数化示意，不是照片，也不能当野外鉴定依据。</p>
          <p>{{ currentSnake.summary }}</p>
          <dl>
            <dt>体长</dt><dd>{{ currentSnake.length }}</dd>
            <dt>毒性</dt><dd>{{ currentSnake.venom }} · {{ currentSnake.venomKind }}</dd>
            <dt>食性</dt><dd>{{ currentSnake.diet }}</dd>
            <dt>分布</dt><dd>{{ currentSnake.range }}</dd>
            <dt>易混淆</dt><dd>{{ currentSnake.lookalike }}</dd>
            <dt>保护</dt><dd>{{ currentSnake.protection }}</dd>
            <dt>IUCN</dt><dd>{{ currentSnake.iucn }}</dd>
          </dl>
          <h2>换一条蛇</h2>
          <button v-for="item in snakes" :key="item.id" type="button" class="chain" :class="{ on: snakeId === item.id }" @click="pickSnake(item.id)">
            <strong>{{ item.name }}</strong>
            <span>{{ item.venom }} · {{ item.family }}</span>
            <em>{{ item.scientificName }}</em>
          </button>
          <button type="button" class="solid" @click="snakeTab = 'range'">看省级记录</button>
        </template>
        <template v-else-if="snakeTab === 'fangs'">
          <p>头是不是三角形，说明不了有没有毒。银环蛇头较圆，却是剧毒；王锦蛇头有时显得较宽，却没有毒液。</p>
          <button v-for="item in fangTypes" :key="item.id" type="button" class="chain" :class="{ on: fangId === item.id }" @click="fangId = item.id">
            <strong>{{ item.name }}</strong>
            <em>{{ item.text }}</em>
          </button>
          <h2>毒液大致分成三类</h2>
          <button v-for="item in venomKinds" :key="item.id" type="button" class="chain">
            <strong>{{ item.name }}</strong>
            <span>{{ item.sample }}</span>
            <em>{{ item.text }}</em>
          </button>
        </template>
        <template v-else-if="snakeTab === 'body'">
          <p>下面四种运动只改变示意姿态，不是力学模拟。</p>
          <button v-for="item in snakeMoves" :key="item.id" type="button" class="chain" :class="{ on: snakePose === item.id }" @click="snakePose = item.id">
            <strong>{{ item.name }}</strong>
            <em>{{ item.text }}</em>
          </button>
          <button v-if="currentSnake.hood" type="button" class="solid" @click="snakeHood = !snakeHood">{{ snakeHood ? '收起兜帽' : '展开兜帽' }}</button>
          <button v-if="currentSnake.pit" type="button" class="solid" @click="snakeThermal = !snakeThermal">{{ snakeThermal ? '关闭热感示意' : '颊窝热感示意' }}</button>
          <p v-if="snakeThermal">橙点只表示颊窝的位置。这不是热成像，也看不到真实温度。</p>
          <p>蛇没有外耳，能感到地面震动。分叉的舌把气味送进犁鼻器。蜕下的皮可以连眼上的透明鳞一起脱落。</p>
        </template>
        <template v-else-if="snakeTab === 'aid'">
          <p class="warn">本页是科普示意，不能替代医疗处置。被咬后一律尽快就医。口径依据 WHO 蛇咬伤公开建议。</p>
          <h2>应该做</h2>
          <p v-for="item in aidRight" :key="item">{{ item }}</p>
          <h2>不要做</h2>
          <p v-for="item in aidWrong" :key="item">{{ item }}</p>
          <p>神经毒性咬伤在有训练时可以做加压固定，不要勒成止血带。没有把握就不要绑，直接送医。</p>
        </template>
        <template v-else-if="snakeTab === 'protect'">
          <p>眼镜王蛇列入 2021 年版《国家重点保护野生动物名录》二级。缅甸蟒列入同一名录一级。王锦蛇、黑眉锦蛇、翠青蛇等列入 2023 年调整的“三有”名录。</p>
          <p>一条锦蛇一年能吃下不少鼠。蛇毒也是研究抗血栓药物的材料来源。这些理由都不需要把蛇抓回来。</p>
          <p>看到蛇：打草惊蛇、绕行离开、不捕捉、不买卖、不打死。</p>
          <button v-for="item in snakes" :key="item.id" type="button" class="chain" @click="pickSnake(item.id)">
            <strong>{{ item.name }}</strong>
            <span>{{ item.protection }}</span>
          </button>
        </template>
        <template v-else>
          <p>这一版不绘制中国政区图。现有中国底图没有南海诸岛和九段线，不能拿来当分布底图。下面只列省级记录，不是精确活动点。</p>
          <div class="chips">
            <button type="button" class="chip-btn" :class="{ on: rangeMode === 'china' }" @click="rangeMode = 'china'">中国记录</button>
            <button type="button" class="chip-btn" :class="{ on: rangeMode === 'world' }" @click="rangeMode = 'world'">动物地理分区</button>
          </div>
          <template v-if="rangeMode === 'china'">
            <button v-for="item in snakes.filter((snake) => snake.china)" :key="item.id" type="button" class="chip-btn" :class="{ on: snakeId === item.id }" @click="pickSnake(item.id)">{{ item.name }}</button>
            <h2>{{ currentSnake.name }}</h2>
            <p v-if="!currentSnake.china">{{ currentSnake.range }}</p>
            <p v-else-if="snakeProvinces.length">记录省份：{{ snakeProvinces.join('、') }}。名单来自公开分布描述的节选，不是完整名录。</p>
            <p v-else>本期没有收录它的中国省级记录。</p>
          </template>
          <template v-else>
            <p>分区是动物地理学的示意，不是国界，也不是行政区。</p>
            <button v-for="item in realms" :key="item.id" type="button" class="chain" :class="{ on: realmId === item.id }" @click="realmId = item.id">
              <strong>{{ item.name }}</strong>
              <span>{{ item.en }}</span>
              <em>{{ item.text }}</em>
            </button>
            <button v-for="item in realmSnakes" :key="item.id" type="button" class="chain" @click="pickSnake(item.id)">
              <strong>{{ item.name }}</strong>
              <span>{{ item.venom }} · {{ item.range }}</span>
            </button>
            <p v-if="!realmSnakes.length">该分区暂未收录精选物种。</p>
          </template>
        </template>
      </template>
    </aside>
    <aside v-else-if="showDossier && moduleSection && dossierCollapsed" class="dossier collapsed">
      <button type="button" class="dossier-toggle" @click="dossierCollapsed = false" aria-label="展开信息面板">‹</button>
    </aside>
    <aside v-else-if="showDossier && panel && !dossierCollapsed" class="dossier">
      <button type="button" class="dossier-toggle" @click="dossierCollapsed = true" aria-label="收起信息面板">›</button>
      <template v-if="panel.type === 'animal'">
        <div class="portrait" aria-hidden="true">{{ animalEmoji(panel) }}</div>
        <div class="en">{{ panel.nameEn }}</div>
        <h2>{{ panel.name }}</h2>
        <div class="latin">{{ panel.scientificName }}</div>
        <p>{{ panel.summary }}</p>
        <figure v-if="animalRef(panel.id)" class="ref-shot">
          <img
            :src="animalRef(panel.id).src"
            :alt="panel.name + ' 形态参考图'"
            width="320"
            height="240"
          />
          <figcaption>
            {{ animalRef(panel.id).kind === 'photo' ? '实拍参考' : '模型参考' }}：{{ animalRef(panel.id).credit }}
          </figcaption>
        </figure>
        <dl>
          <dt>分类</dt>
          <dd><button type="button" class="dt-link" @click="openTaxonomy(panel)">{{ categoryName(panel.category) }} ›</button></dd>
          <dt>所在区域</dt><dd>{{ panel.habitatName }}</dd>
          <dt>分布</dt><dd>{{ panel.range }}</dd>
          <dt>食性</dt><dd>{{ dietName(panel.diet) }} · {{ panel.activity }}</dd>
          <dt>体型</dt><dd>{{ panel.size }}</dd>
          <dt>寿命</dt><dd>{{ panel.lifespan }}</dd>
          <dt>保护</dt>
          <dd><button type="button" class="dt-link" @click="openConservation(panel)">{{ panel.status }} ›</button></dd>
          <dt>来源</dt><dd>{{ panel.source }}。{{ panel.fact }}</dd>
        </dl>
        <div v-if="soundFor(panel) || panel.id === 'green-sea-turtle' || panel.insect" class="dt-actions">
          <button v-if="soundFor(panel)" type="button" class="solid" @click="playSound(soundFor(panel))">
            🔊 听{{ soundFor(panel).name }}
          </button>
          <button v-if="panel.id === 'green-sea-turtle'" type="button" class="solid" @click="openLifecycle(panel)">
            🥚 看生命周期
          </button>
          <button v-if="panel.insect" type="button" class="solid" @click="enterInsectWorld(panel)">
            🐞 进入昆虫世界
          </button>
        </div>
        <p class="warn">{{ zooMode ? '园区里这一只是低多边形示意，不是照片，也不是精确解剖。' : '台上这一只是单品示意，不是照片。栖息地里仍是轻量模型。' }}{{ animalRef(panel.id) ? '上方参考图仅作形态对照，与站内模型不是同一套几何。' : '' }}</p>
        <button type="button" class="solid" @click="backToHabitat">回到区域</button>
      </template>
      <template v-else-if="panel.type === 'plant'">
        <div class="portrait" aria-hidden="true">{{ panel.emoji || '🌿' }}</div>
        <div class="en">{{ panel.nameEn }}</div>
        <h2>{{ panel.name }}</h2>
        <div class="latin">{{ panel.scientificName }}</div>
        <p>{{ panel.summary }}</p>
        <dl>
          <dt>分类</dt><dd>{{ plantCategoryName(panel.category) }}</dd>
          <dt>所在区域</dt><dd>{{ panel.habitatName }}</dd>
          <dt>生境</dt><dd>{{ panel.sub }}</dd>
          <dt>分布</dt><dd>{{ panel.range }}</dd>
          <dt>形态</dt><dd>{{ panel.size }}</dd>
          <dt>生长</dt><dd>{{ panel.lifespan }}</dd>
          <dt>适应</dt><dd>{{ panel.fact }}</dd>
          <dt>来源</dt><dd>{{ panel.source }}</dd>
        </dl>
        <p class="warn">园区里这一株是方块积木示意，不是照片，也不是精确植物学解剖。</p>
        <button type="button" class="solid" @click="backToHabitat">回到区域</button>
      </template>
      <template v-else-if="panel.type === 'habitat'">
        <div class="continent-header">
          <span class="continent-emoji" aria-hidden="true">{{ panel.emoji || '🌍' }}</span>
          <div class="continent-badge" :class="panel.kind">{{ panel.kind === 'ocean' ? '四大洋' : '七大洲' }}</div>
        </div>
        <div class="en">{{ panel.en }}</div>
        <h2>{{ panel.name }}</h2>
        <p class="region-summary">{{ panel.summary }}</p>

        <!-- 地形特征 -->
        <div v-if="panel.terrain && panel.terrain.length" class="geo-section">
          <div class="geo-title">🏔️ 地形特征</div>
          <ul class="geo-list">
            <li v-for="(item, idx) in panel.terrain" :key="idx">{{ item }}</li>
          </ul>
        </div>

        <!-- 气候类型 -->
        <div v-if="panel.climate && panel.climate.length" class="geo-section">
          <div class="geo-title">🌡️ 气候类型</div>
          <ul class="geo-list">
            <li v-for="(item, idx) in panel.climate" :key="idx">{{ item }}</li>
          </ul>
        </div>

        <!-- 代表动物预览 -->
        <div class="geo-section">
          <div class="geo-title">🐾 代表动物</div>
          <div class="animal-preview-grid">
            <button
              v-for="(animal, idx) in (panel.animals || []).slice(0, 8)"
              :key="animal.id"
              type="button"
              class="animal-preview"
              :title="animal.name"
              @click="openAnimal(animal)"
            >
              <span class="ap-emoji">{{ animalEmoji(animal) }}</span>
              <span class="ap-name">{{ animal.name }}</span>
            </button>
          </div>
          <p class="geo-hint">点击任意动物查看详情，共收录 {{ (panel.animals || []).length }} 个物种</p>
        </div>

        <!-- 代表植物预览 -->
        <div class="geo-section">
          <div class="geo-title">🌿 代表植物</div>
          <div class="animal-preview-grid">
            <button
              v-for="item in (PLANTS_BY_REGION[panel.id] || []).slice(0, 8)"
              :key="item.id"
              type="button"
              class="animal-preview"
              :title="item.name"
              @click="openPlant(item)"
            >
              <span class="ap-emoji">{{ item.emoji }}</span>
              <span class="ap-name">{{ item.name }}</span>
            </button>
          </div>
          <p class="geo-hint">点击任意植物查看详情，共收录 {{ (PLANTS_BY_REGION[panel.id] || []).length }} 种植物</p>
        </div>
      </template>
      <template v-else-if="panel.type === 'food'">
        <div class="en">FOOD WEB</div>
        <h2>草原食物网</h2>
        <p>点一个物种，高亮它吃什么。这是示意关系，不是完整生态调查。</p>
        <button
          v-for="node in foodLinks"
          :key="node.id"
          type="button"
          class="chain"
          :class="{ on: foodActive.has(node.id) }"
          @click="foodFocus = node.id"
        >
          <strong>{{ node.name }}</strong>
          <span>{{ node.role }}</span>
          <em v-if="node.eats.length">吃 {{ eatenNames(node) }}</em>
        </button>
        <p class="note">真实的草原食物网比这复杂得多，这里只画一条能看懂的链。</p>
        <button type="button" class="solid" @click="backToHabitat">回到区域</button>
      </template>
      <template v-else-if="panel.type === 'lab'">
        <div class="en">ECO LAB</div>
        <h2>森林数量示意</h2>
        <p>草、鹿、狼按简化规则互相影响。这不是预测模型，只能用来看「一环变了，别处会跟着变」。</p>
        <label>狼 {{ wolves }}<input v-model.number="wolves" type="range" min="0" max="12" step="1" /></label>
        <label>鹿 {{ deer }}<input v-model.number="deer" type="range" min="0" max="30" step="1" /></label>
        <label>草 {{ grass }}<input v-model.number="grass" type="range" min="0" max="100" step="1" /></label>
        <button type="button" class="solid" @click="stepLab">推演一步</button>
        <p>{{ labNote }}</p>
        <button type="button" class="solid" @click="backToHabitat">回到区域</button>
      </template>
      <template v-else-if="panel.type === 'lifecycle'">
        <div class="en">LIFE CYCLE</div>
        <h2>绿海龟的一生</h2>
        <p>{{ lifeStages[stage].text }}</p>
        <div class="chips">
          <button v-for="(item, index) in lifeStages" :key="item.id" type="button" class="chip-btn" :class="{ on: stage === index }" @click="stage = index">{{ item.name }}</button>
        </div>
        <p class="note">四个阶段是通俗分法。从破壳到性成熟还要经过十几年，中间大部分时间在远海漂流。</p>
        <button type="button" class="solid" @click="backToHabitat">回到区域</button>
      </template>
      <template v-else-if="panel.type === 'night'">
        <div class="en">NIGHT SAFARI</div>
        <h2>夜间观察</h2>
        <p>园区调暗了，昼行动物停下来。下面是{{ zoneId ? '这个区域' : '全园' }}还会活动的物种。</p>
        <div class="dt-actions">
          <button type="button" class="solid" @click="toggleTorch">{{ torchOn ? '关闭手电' : '打开手电' }}</button>
          <button type="button" class="solid" @click="exitNight">回到白天</button>
        </div>
        <button v-for="item in nocturnal" :key="item.id" type="button" class="chain" @click="openAnimal(item)">
          <strong>{{ item.name }}</strong>
          <span>{{ item.activity }}</span>
          <em>{{ item.habitatName }} · {{ item.status }}</em>
        </button>
        <p v-if="!nocturnal.length" class="note">这个区域暂时没有收录夜行物种，换一个洲看看。</p>
        <p class="warn">手电是示意光源。真实观察野生动物要避免直射眼睛，也不要用强光长时间照射。</p>
      </template>
      <template v-else-if="panel.type === 'taxonomy'">
        <div class="en">TAXONOMY</div>
        <h2>{{ panel.name }} 的分类</h2>
        <p>生物分类用「界门纲目科属种」七个等级，从宽到窄。这是速查口径，不是完整分类学教程。</p>
        <div class="rank-list">
          <div v-for="item in taxonomyRanks" :key="item.id" class="rank-row" :class="{ on: item.id === 'class' }">
            <span class="rank-name">{{ item.rank }}<em>{{ item.en }}</em></span>
            <span class="rank-example">{{ item.id === 'class' ? panel.className : item.example }}</span>
            <span class="rank-note">{{ item.note }}</span>
          </div>
        </div>
        <p class="note">「种」是分类的基本单位；同种个体能自然交配产生可育后代。传统分类与现代分子系统学会有出入，这里采用通俗口径。</p>
        <button type="button" class="solid" @click="backToPanel">返回 {{ panel.name }}</button>
      </template>
      <template v-else-if="panel.type === 'conservation'">
        <div class="en">IUCN</div>
        <h2>{{ panel.status }}</h2>
        <p>{{ threatText(panel.status) }}</p>
        <p class="note">等级以 iucnredlist.org 最新评估为准。本站只是把公开类别抄过来，不做二次判断。</p>
        <h2>同一等级的其他物种</h2>
        <button v-for="item in sameRank" :key="item.id" type="button" class="chain" @click="openAnimal(item)">
          <strong>{{ item.name }}</strong>
          <span>{{ item.status }}</span>
          <em>{{ item.habitatName }}</em>
        </button>
        <button type="button" class="solid" @click="backToPanel">返回 {{ panel.name }}</button>
      </template>
      <template v-else>
        <div class="en">{{ panel.en }}</div>
        <h2>{{ panel.name }}</h2>
        <p>{{ panel.summary || panel.text }}</p>
        <p v-if="panel.size">体型：{{ panel.size }}</p>
        <p v-if="panel.type === 'habitat'">天上绕飞的一小群是示意，用来表示天空里有鸟，不是某一种鸟，也不是照片。</p>
        <div v-if="panel.subs" class="chips">
          <span v-for="sub in panel.subs" :key="sub">{{ sub }}</span>
        </div>
        <p v-if="panel.sectionName">{{ panel.sectionName }} · 示意模型</p>
      </template>
    </aside>
    <aside v-else-if="showDossier && panel && dossierCollapsed" class="dossier collapsed">
      <button type="button" class="dossier-toggle" @click="dossierCollapsed = false" aria-label="展开信息面板">‹</button>
    </aside>

    <div class="dock" v-if="section !== 'snakes'">
      <label>时刻 {{ hour }} 时<input v-model.number="hour" type="range" min="0" max="23" step="1" @input="onHour" /></label>
      <select v-model="weather" @change="onWeather">
        <option value="sunny">晴</option>
        <option value="rain">雨</option>
        <option value="storm">风暴</option>
        <option value="snow">雪</option>
        <option value="dust">沙尘</option>
      </select>
      <label v-if="section === 'migration'">月份 {{ month + 1 }}<input v-model.number="month" type="range" min="0" max="11" step="1" @input="onMonth" /></label>
      <router-link v-if="section === 'insect'" class="solid" to="/micro">想看细胞和原子？进入微观奇境</router-link>
      <span v-if="freeRoam">WASD 移动，QE 升降，拖拽仍可转向</span>
    </div>

  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WorldMenu from '../components/WorldMenu.vue'
import { CATEGORIES, DIETS, HABITATS, allAnimals } from '../wildlife/habitats.js'
import { PLANTS_BY_REGION, allPlants, plantCategoryName } from '../wildlife/plants.js'
import { FOOD_LINKS, LIFE_STAGES, MIGRATIONS, SECTIONS, SOUNDS, SOUND_BY_ANIMAL, SPECIALS, TAXONOMY_CLASSES, TAXONOMY_RANKS, THREATS } from '../wildlife/features.js'
import { AID_RIGHT, AID_WRONG, FANG_TYPES, MOVES, SNAKE_TABS, SNAKES, VENOM_KINDS, snakeById } from '../wildlife/snakes.js'
import { REALMS, provincesForSpecies, speciesInRealm } from '../wildlife/snakeMapData.js'
import { WildlifeScene } from '../wildlife/WildlifeScene.js'
import { ZooScene } from '../wildlife/ZooScene.js'
import { LANDMARKS } from '../wildlife/landmarks.js'
import { animalEmoji } from '../wildlife/animalEmoji.js'
import { animalRef } from '../wildlife/animalRefs.js'
import { INSECTS_BY_REGION } from '../wildlife/insects.js'

// 蛇族图鉴主画面直接用原样接入的「蛇类大集合」页（10 种蛇，three 0.160 与原 HTML 一致）
const snakeCompareUrl = `${import.meta.env.BASE_URL}snakeall/index.html`

const habitats = HABITATS
const continents = computed(() => habitats.filter((h) => h.kind === 'continent'))
const oceans = computed(() => habitats.filter((h) => h.kind === 'ocean'))
// 园区昆虫并入动物数据源，使点击 / ?animal= 深链 / 图鉴筛选走同一条路径
const insects = Object.entries(INSECTS_BY_REGION).flatMap(([habitatId, list]) => {
  const habitat = habitats.find((h) => h.id === habitatId)
  return list.map((item) => ({ ...item, habitatId, habitatName: habitat?.name || '园区' }))
})
const animals = [...allAnimals(), ...insects]
const plants = allPlants()
// 右侧档案里要把 category / diet 的 id 翻成中文
const categories = CATEGORIES
const diets = DIETS
const sections = SECTIONS
const route = useRoute()
const router = useRouter()
const foodLinks = FOOD_LINKS
const lifeStages = LIFE_STAGES
const migrations = MIGRATIONS
const sounds = SOUNDS
const canvasRef = ref(null)
const zooCanvasRef = ref(null)
const labels = ref([])
const zoneId = ref('')
const zooToast = ref('')
// 园区场景分类：全部 / 动物 / 植物 / 地标 / 蛇
const sceneFilters = [
  { id: 'all', name: '全部' },
  { id: 'animal', name: '🐾 动物' },
  { id: 'insect', name: '🐛 昆虫' },
  { id: 'plant', name: '🌿 植物' },
  { id: 'landmark', name: '🗿 地标' },
  { id: 'snake', name: '🐍 蛇' }
]
const sceneFilter = ref('all')
const view = ref('earth')
const section = ref('world')
const panel = ref(null)
const reduced = ref(false)
const hour = ref(14)
const weather = ref('sunny')
const month = ref(6)
const freeRoam = ref(false)
const dossierCollapsed = ref(false)
// 蛇族图鉴：默认全宽展示 3D 对比页；打开此开关才显示右侧图鉴面板（看其它 12 种蛇）
const snakeDossierOpen = ref(false)
// 蛇图鉴未打开图鉴开关时，隐藏所有 dossier，让对比页全宽
const showDossier = computed(() => section.value !== 'snakes' || snakeDossierOpen.value)
const stage = ref(0)
const foodFocus = ref('lion')
const snakeTab = ref('atlas')
const snakeId = ref(SNAKES[0].id)
const snakePose = ref(SNAKES[0].pose)
const snakeHood = ref(false)
const snakeThermal = ref(false)
const fangId = ref('front')
const rangeMode = ref('china')
const realmId = ref('indomalayan')
const snakeTabs = SNAKE_TABS
const snakes = SNAKES
const fangTypes = FANG_TYPES
const venomKinds = VENOM_KINDS
const snakeMoves = MOVES
const aidRight = AID_RIGHT
const aidWrong = AID_WRONG
const realms = REALMS
const wolves = ref(3)
const deer = ref(10)
const grass = ref(70)
const labNote = ref('草长出来，鹿吃草，狼吃鹿。数量到 0 就表示这条链断了。')
const habitatIds = new Set(HABITATS.map((item) => item.id))
// 只剩两个模块还需要整块场景：迁徙路线和蛇族图鉴。其余都嵌进园区和档案里了。
const moduleIds = ['migration', 'snakes']
const taxonomyRanks = TAXONOMY_RANKS
const taxonomyClasses = TAXONOMY_CLASSES
// 从地标进入的模块，记下出发的区域，好让「返回」能回到那片园区
const returnTo = ref('')
const migrationFocus = ref('')
const torchOn = ref(false)
const panelBack = ref(null)

const moduleSection = computed(() => moduleIds.includes(section.value))
const navSections = computed(() => sections.filter((item) => !item.hidden))
// 地球栏目渲染 WildlifeScene 的地球，其余三个走动物园的洲形状园区
const zooMode = computed(() => ['habitats', 'animals', 'plants'].includes(section.value))

// 底栏动物带：跟着当前园区走，全园总览时铺全部物种。
// 轨道要位移 -50% 才无缝，所以整份列表复制一遍；物种太少时先自身重复几轮填满宽度。
const marqueeBase = computed(() => {
  const pool = zoneId.value ? animals.filter((item) => item.habitatId === zoneId.value) : animals
  return pool.length ? pool : animals
})
const marqueeAnimals = computed(() => {
  const base = marqueeBase.value
  const times = Math.max(1, Math.ceil(18 / Math.max(1, base.length)))
  const one = Array.from({ length: times }, () => base).flat()
  return [...one, ...one]
})
// 速度恒定：每个胶囊约 1.35s 走完自身宽度
const marqueeDuration = computed(() => Math.round(marqueeAnimals.value.length * 1.35))
const sectionMeta = computed(() => sections.find((item) => item.id === section.value))
const title = computed(() => {
  if (section.value === 'world') return '地球家园'
  if (section.value === 'plants') return '奇妙 3D 植物园'
  if (zooMode.value) return '奇妙 3D 动物园'
  return sectionMeta.value?.name || '探索地球 · 发现生命'
})
const subtitle = computed(() => {
  if (section.value === 'world') return '🌍 拖拽旋转地球，点击七大洲或四大洋的光球，进入该洲的形状园区，看它的地形、气候和动物。'
  if (section.value === 'plants') return '🖱️ 拖拽旋转视角 · 滚轮缩放 · 每个园区都有该洲的代表植物，点植物看它的档案。'
  if (zooMode.value) return '🖱️ 拖拽旋转视角 · 滚轮缩放 · 点动物看档案，点园区里的海沟、化石、蚁丘、路标能进对应的专题。'
  if (section.value === 'deep') return SPECIALS.deep.summary
  if (section.value === 'prehistoric') return SPECIALS.prehistoric.summary
  if (section.value === 'insect') return SPECIALS.insect.summary
  if (section.value === 'snakes') return '辨认不可靠，靠近和捕捉都不要做。被咬后尽快就医。模型和分布都是示意。'
  if (SPECIALS[section.value]) return SPECIALS[section.value].summary
  return '单击区域探索地理知识，单击动物打开百科。体型和距离是艺术化示意。保护等级以 iucnredlist.org 最新评估为准。'
})
const foodActive = computed(() => {
  const seen = new Set()
  const walk = (id) => {
    if (!id || seen.has(id)) return
    seen.add(id)
    const node = foodLinks.find((item) => item.id === id)
    node?.eats.forEach(walk)
  }
  walk(foodFocus.value)
  return seen
})
const threatened = computed(() => animals.filter((item) => ['CR', 'EN', 'VU', 'NT'].includes(rankOf(item.status))))
/** 同一保护等级的其他物种，用于档案里「保护」下钻。 */
const sameRank = computed(() => {
  const rank = rankOf(panel.value?.status || '')
  if (!rank) return []
  return threatened.value.filter((item) => rankOf(item.status) === rank && item.id !== panel.value?.id).slice(0, 8)
})
/** 夜间观察列出当前区域（没选区就是全园）还会活动的物种。 */
const nocturnal = computed(() => {
  const pool = zoneId.value ? animals.filter((item) => item.habitatId === zoneId.value) : animals
  return pool.filter((item) => /夜行|夜间|晨昏/.test(item.activity || '')).slice(0, 12)
})
const currentSnake = computed(() => snakeById(snakeId.value))
const snakeProvinces = computed(() => provincesForSpecies(snakeId.value))
const realmSnakes = computed(() => speciesInRealm(realmId.value))

let scene = null
let zooScene = null
let toastTimer = null

function categoryName(id) {
  return categories.find((item) => item.id === id)?.name || id
}

function dietName(id) {
  return diets.find((item) => item.id === id)?.name || id
}

function rankOf(status) {
  return String(status).slice(0, 2)
}

function threatText(status) {
  return THREATS[rankOf(status)] || '对照 IUCN 红色名录查看最新说明。'
}

function eatenNames(node) {
  return node.eats.map((id) => foodLinks.find((item) => item.id === id)?.name || id).join('、')
}

function openSection(id) {
  section.value = id
  panel.value = null
  returnTo.value = ''
  scene?.setNightSafari(false)
  if (id === 'world') {
    zoneId.value = ''
    view.value = 'earth'
    scene?.showEarth(false)
    return
  }
  if (id === 'habitats' || id === 'animals' || id === 'plants') {
    // 一次只显示一片园区，所以进来就落在「当前洲」或者第一片
    view.value = ''
    const zone = habitatIds.has(zoneId.value) ? zoneId.value : habitats[0].id
    zoneId.value = zone
    zooScene?.showZone(zone)
    return
  }
  if (id === 'migration') {
    // 迁徙已经独立成专题页（3D 现场 + 2D 路线图），这里只负责把物种带过去
    const species = migrationFocus.value || ''
    router.push({ path: '/migration', query: species ? { species } : {} })
    return
  }
  if (id === 'deep' || id === 'prehistoric' || id === 'insect') {
    view.value = id
    scene?.showSpecial(id)
    return
  }
  if (id === 'snakes') {
    view.value = 'snakes'
    scene?.showSnakes()
    syncSnake()
    return
  }
  view.value = 'earth'
  scene?.showEarth(false)
}

/** 切换园区内的场景分类，只显示选中的展品。 */
function setSceneFilter(id) {
  sceneFilter.value = id
  zooScene?.setFilter(id)
}

/** 区域名，用在「返回 XX 洲」这类按钮上。 */
function regionName(id) {
  return habitats.find((item) => item.id === id)?.name || '园区'
}

/** 从地标、蛇、月亮进入模块后，回到出发的那片园区。 */
function backToRegion() {
  const id = returnTo.value
  returnTo.value = ''
  torchOn.value = false
  zooScene?.setNightFocus(false)
  if (id && habitatIds.has(id)) {
    openHabitat(id)
    return
  }
  section.value = 'habitats'
  if (!habitatIds.has(zoneId.value)) zoneId.value = habitats[0].id
  zooScene?.showOverview()
}

/**
 * 地标入口。三类去向：
 * 1) 需要整块场景的模块（深海 / 史前 / 昆虫 / 迁徙）切到地球画布，并记下回来的区域；
 * 2) 园区内的模块（食物网 / 沙盘 / 生命周期）不换画布，只把镜头推到那片园区再开面板；
 * 3) 蛇直接进蛇族图鉴。
 */
function openLandmark(lm) {
  returnTo.value = lm.region
  zoneId.value = lm.region
  if (lm.target === 'deep' || lm.target === 'prehistoric' || lm.target === 'insect') {
    openSection(lm.target)
    returnTo.value = lm.region
    if (lm.target === 'prehistoric' && lm.focus) {
      const creature = SPECIALS.prehistoric.creatures.find((item) => item.id === lm.focus)
      if (creature) panel.value = { type: 'special', ...creature, sectionName: SPECIALS.prehistoric.name }
    }
    return
  }
  if (lm.target === 'migration') {
    // 三个迁徙路标都通向独立的迁徙专题页，并带上要看的物种
    const species = lm.focus || ''
    router.push({ path: '/migration', query: species ? { species } : {} })
    return
  }
  if (lm.target === 'village') {
    router.push({ path: '/village' })
    return
  }
  if (lm.target === 'beehive') {
    router.push({ path: '/hiveworld' })
    return
  }
  zooScene?.focusLandmark(lm.id)
  // 带上 habitatId，「回到区域」才有目标；lifecycle 同此
  if (lm.target === 'food') panel.value = { type: 'food', habitatId: lm.region }
  else if (lm.target === 'lab') panel.value = { type: 'lab', habitatId: lm.region }
  else if (lm.target === 'lifecycle') panel.value = { type: 'lifecycle', habitatId: lm.region }
}

/** 档案里点「分类」：展开界门纲目科属种，并标出这一纲。 */
function openTaxonomy(item) {
  panelBack.value = panel.value
  panel.value = {
    type: 'taxonomy',
    name: item.name,
    className: categoryName(item.category),
    habitatId: item.habitatId
  }
}

/** 档案里点「保护」：解释等级，并列出同一等级的其他物种。 */
function openConservation(item) {
  panelBack.value = panel.value
  panel.value = {
    type: 'conservation',
    name: item.name,
    status: item.status,
    habitatId: item.habitatId
  }
}

function openLifecycle(item) {
  panelBack.value = panel.value
  stage.value = 0
  panel.value = { type: 'lifecycle', name: item.name, habitatId: item.habitatId }
}

function backToPanel() {
  panel.value = panelBack.value
  panelBack.value = null
}

/** 哪些动物有可试听的合成音。 */
function soundFor(item) {
  const id = SOUND_BY_ANIMAL[item?.id]
  if (!id) return null
  return sounds.find((sound) => sound.id === id) || null
}

function toggleTorch() {
  torchOn.value = !torchOn.value
  zooScene?.setNightFocus(torchOn.value)
}

function exitNight() {
  torchOn.value = false
  zooScene?.setNightFocus(false)
  hour.value = 14
  onHour()
  panel.value = null
}

/** 「看全园区」：从单个物种的聚焦视角退回整片围栏，园区里的动物全部露出来。 */
function showZooOverview() {
  panel.value = null
  if (zooMode.value) {
    const zone = habitatIds.has(zoneId.value) ? zoneId.value : habitats[0].id
    zoneId.value = zone
    zooScene?.showZone(zone)
    return
  }
  section.value = 'habitats'
  // showOverview 在无 zoneId 时回退到第一片园区，Vue 侧要跟着同步，导航才有高亮
  if (!habitatIds.has(zoneId.value)) zoneId.value = habitats[0].id
  zooScene?.showOverview()
}

function showZooToast(text) {
  zooToast.value = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { zooToast.value = '' }, 2600)
}

/** 进入某个区域的洲形状园区（地球光球、左侧导航、底栏都走这里）。 */
function openHabitat(id) {
  section.value = 'habitats'
  view.value = id
  zoneId.value = id
  panel.value = null
  returnTo.value = ''
  // 换园区时重置分类，否则在没蛇/没地标的园区会看到空围栏
  if (sceneFilter.value !== 'all') setSceneFilter('all')
  zooScene?.focusZone(id)
}

function openAnimal(item, instant = false) {
  section.value = 'animals'
  view.value = item.habitatId
  zoneId.value = item.habitatId || ''
  zooScene?.focusAnimal(item.id, instant === true)
}

function openPlant(item, instant = false) {
  section.value = 'plants'
  view.value = item.habitatId
  zoneId.value = item.habitatId || ''
  zooScene?.focusPlant(item.id, instant === true)
}

/**
 * 从园区点开一只昆虫后，可以直接进入「昆虫世界」微距场景。
 * 带上 species / shape / name，昆虫世界首屏就会把镜头落到同一只身上。
 */
function enterInsectWorld(item) {
  const target = item || panel.value
  if (!target) return
  router.push({
    path: '/insectworld',
    query: { species: target.id, shape: target.shape || '', name: target.name || '' }
  })
}

function onLabel(lab) {
  if (lab.kind === 'zoozone') openHabitat(lab.id)
  else if (lab.kind === 'zooanthill') router.push('/antking')
  else if (lab.kind === 'zooanimal') {
    const item = animals.find((animal) => animal.id === lab.id)
    if (item) openAnimal(item)
  } else if (lab.kind === 'zooplant') {
    const item = plants.find((plant) => plant.id === lab.id)
    if (item) openPlant(item)
  } else if (lab.kind === 'zoosnake') {
    returnTo.value = zoneId.value
    pickSnake(lab.id)
  } else if (lab.kind === 'zoolandmark') {
    const item = LANDMARKS.find((mark) => mark.id === lab.id)
    if (item) openLandmark(item)
  } else if (lab.kind === 'habitat') openHabitat(lab.id)
  else if (lab.kind === 'animal') {
    const item = animals.find((animal) => animal.id === lab.id)
    if (item) openAnimal(item)
  } else if (lab.kind === 'migration') {
    const route = migrations.find((item) => item.id === lab.id)
    if (route) panel.value = { type: 'migration', ...route }
  } else if (lab.kind === 'special') {
    const spec = SPECIALS[view.value]
    const creature = spec?.creatures.find((item) => item.id === lab.id)
    if (creature) panel.value = { type: 'special', ...creature, sectionName: spec.name }
  }
}

function pickSnake(id) {
  const item = snakeById(id)
  snakeId.value = item.id
  snakePose.value = item.pose
  snakeHood.value = false
  snakeThermal.value = false
  // openSection 会清掉 returnTo，这里先存下来再放回去
  const back = returnTo.value
  if (section.value !== 'snakes') openSection('snakes')
  returnTo.value = back
}

/** 点月亮：园区调暗，开手电，列出还醒着的物种。 */
function enterNight() {
  hour.value = 22
  torchOn.value = true
  zooScene?.setNightFocus(true)
  panel.value = { type: 'night' }
  showZooToast('月亮出来了：下面是还醒着的物种')
}

function syncSnake() {
  const item = currentSnake.value
  scene?.setSnakeExhibit({
    ...item,
    pose: snakePose.value,
    hoodOpen: snakeHood.value && item.hood,
    thermal: snakeThermal.value && item.pit,
    fang: snakeTab.value === 'fangs' ? fangId.value : ''
  })
}

watch([snakeId, snakePose, snakeHood, snakeThermal, snakeTab, fangId], () => {
  if (section.value === 'snakes') syncSnake()
})

// 切换到动物园 canvas 后重新测量尺寸，避免相机比例失真
// 同路由内点搜索结果等只改 query 时，也要真正驱动场景
watch(() => ({ ...route.query }), () => {
  if (!scene || !zooScene) return
  applyRouteQuery()
})

// 两个 3D 场景只让前台的那个渲染，避免双倍 GPU 开销
watch(zooMode, (on) => {
  if (scene) scene.active = !on
  if (zooScene) zooScene.active = on
}, { immediate: true })

watch(section, () => {
  if (!zooMode.value) return
  nextTick(() => zooScene?.refresh())
})

function onHour() {
  const h = Number(hour.value)
  scene?.setHour(h)
  zooScene?.setHour(h)
  // 拖回白天就自动关掉夜间观察，免得画面还压着一层暗色
  const night = h < 5 || h >= 19
  if (!night && torchOn.value) {
    torchOn.value = false
    zooScene?.setNightFocus(false)
  }
}

function onWeather() {
  scene?.setWeather(weather.value)
  zooScene?.setWeather(weather.value)
}

function onMonth() {
  scene?.setMonth(Number(month.value))
}

function toggleRoam() {
  freeRoam.value = !freeRoam.value
  scene?.setFreeRoam(freeRoam.value)
}

function playSound(item) {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  if (!playSound.ctx) playSound.ctx = new Ctx()
  const ctx = playSound.ctx
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = item.type
  osc.frequency.value = item.freq
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.04)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.7)
}

function stepLab() {
  const nextGrass = Math.max(0, Math.min(100, grass.value + 8 - deer.value * 1.2))
  const nextDeer = Math.max(0, Math.min(40, deer.value + deer.value * 0.12 - wolves.value * 0.85))
  const nextWolves = Math.max(0, Math.min(16, wolves.value + (deer.value > wolves.value * 2 ? 0.25 : -0.4)))
  grass.value = Math.round(nextGrass)
  deer.value = Math.round(nextDeer)
  wolves.value = Math.round(nextWolves)
  if (grass.value === 0) labNote.value = '草被吃光，鹿接下来会下降。'
  else if (deer.value === 0) labNote.value = '鹿没有了，狼会跟着减少。'
  else labNote.value = `草 ${grass.value}，鹿 ${deer.value}，狼 ${wolves.value}。`
}

function backToHabitat() {
  const id = panel.value?.habitatId
  if (id) openHabitat(id)
}

function toggleMotion() {
  reduced.value = !reduced.value
  scene?.setReduced(reduced.value)
  zooScene?.setReduced(reduced.value)
}

/** 深链 section 必须走 openSection，否则只换 UI、场景不跟着切。 */
function applyRouteQuery() {
  const qSection = typeof route.query.section === 'string' ? route.query.section : ''
  if (qSection && sections.some((s) => s.id === qSection)) openSection(qSection)
}

onMounted(() => {
  scene = new WildlifeScene(canvasRef.value, {
    onSelect: (meta) => {
      if (meta?.type === 'habitat') {
        if (section.value === 'world') {
          // 地球 → 点击洲光球 → 进入该洲的形状园区，同时打开地理面板
          openHabitat(meta.id)
          panel.value = meta
          return
        }
        panel.value = meta
        view.value = meta.id
        return
      }
      if (!zooMode.value) panel.value = meta
      if (meta?.type === 'animal') view.value = meta.habitatId
      if (!meta && section.value === 'world') view.value = 'earth'
    },
    onLabels: (list) => {
      if (!zooMode.value) labels.value = list
    }
  })
  scene.init()
  zooScene = new ZooScene(zooCanvasRef.value, {
    onSelect: (meta) => {
      if (!meta) return
      // 蚁洞、蛇、地标、月亮是模块入口，不是展品，先分流再谈面板
      if (meta.type === 'anthill') {
        router.push('/antking')
        return
      }
      // 园区蜂巢树：点蜜蜂进昆虫世界，点巢体进蜂巢切面世界
      if (meta.type === 'bee') {
        router.push('/insectworld')
        return
      }
      if (meta.type === 'hivebody') {
        router.push('/hiveworld')
        return
      }
      if (meta.type === 'snake') {
        returnTo.value = meta.habitatId || zoneId.value
        pickSnake(meta.id)
        return
      }
      if (meta.type === 'landmark') {
        openLandmark(meta)
        return
      }
      if (meta.type === 'moon') {
        enterNight()
        return
      }
      panel.value = meta
      if (meta.type === 'animal' || meta.type === 'plant') {
        zoneId.value = meta.habitatId || ''
        showZooToast(`${meta.name}：${meta.summary || meta.fact || ''}`.slice(0, 56))
      } else if (meta.type === 'habitat') {
        zoneId.value = meta.id
      }
    },
    onLabels: (list) => {
      if (zooMode.value) labels.value = list
    }
  })
  zooScene.init()
  // watch 的 immediate 在场景创建前跑过，这里补上初始激活状态
  scene.active = !zooMode.value
  zooScene.active = zooMode.value
  const qAnimal = typeof route.query.animal === 'string' ? route.query.animal : ''
  if (qAnimal) {
    const item = animals.find((animal) => animal.id === qAnimal)
    // 深链首屏直接落到聚焦视角；用户手动点击仍保留平滑飞行
    if (item) openAnimal(item, true)
  }
  const qPlant = typeof route.query.plant === 'string' ? route.query.plant : ''
  if (!qAnimal && qPlant) {
    const item = plants.find((plant) => plant.id === qPlant)
    if (item) openPlant(item, true)
  }
  const qRegion = typeof route.query.region === 'string' ? route.query.region : ''
  if (!qAnimal && !qPlant && qRegion && habitatIds.has(qRegion)) openHabitat(qRegion)
  else if (!qAnimal && !qPlant) applyRouteQuery()
})

onUnmounted(() => {
  clearTimeout(toastTimer)
  scene?.dispose()
  zooScene?.dispose()
  scene = null
  zooScene = null
})
</script>

<style scoped>
.wild {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #07140f;
  color: #e7f2ea;
  font-family: "Segoe UI", "PingFang SC", sans-serif;
}

.wild-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* 蛇族图鉴主画面：原样接入的 3D 对比页，铺满主区域、右侧给信息面板留位 */
.snake-compare-frame {
  position: absolute;
  top: 48px;
  left: 0;
  width: 100%;
  height: calc(100% - 48px);
  border: 0;
  background: #141b17;
  z-index: 1;
}
.snake-compare-frame.with-dossier { width: calc(100% - 332px); }
@media (max-width: 820px) {
  .snake-compare-frame.with-dossier { width: 100%; }
}

.wild-top,
.wild-nav,
.dossier,
.gallery,
.pin {
  position: absolute;
  z-index: 2;
}

/* 标题与统计同一行、说明另起一行，避免三者挤在窄区域里互相折行 */
.wild-top {
  top: 56px;
  left: 196px;
  right: 330px;
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'heading stats'
    'desc desc';
  align-items: end;
  gap: 5px 1rem;
  pointer-events: none;
}

.wild-top > div:first-child {
  grid-area: heading;
  min-width: 0;
}

.kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: #d4b483;
}

.wild-top h1 {
  margin: 0;
  font-size: 26px;
  font-weight: 560;
  white-space: nowrap;
}

.wild-top p {
  grid-area: desc;
  margin: 0;
  color: rgba(231, 242, 234, 0.7);
  font-size: 13px;
  min-width: 0;
}

.stats {
  grid-area: stats;
  justify-self: end;
  display: flex;
  gap: 0.7rem;
  white-space: nowrap;
  font-size: 12px;
  color: #d4b483;
}

.section-select {
  display: none;
}

.wild-nav {
  top: 48px;
  bottom: 210px;
  left: 0;
  width: 180px;
  overflow: auto;
  padding: 0.7rem;
  background: linear-gradient(90deg, rgba(7, 20, 15, 0.86), rgba(7, 20, 15, 0.2));
}

/* 动物园模式下左侧导航收窄、更透明，少挡 3D 场景 */
.wild.zoo-mode .wild-nav {
  width: 150px;
  padding: 0.5rem 0.45rem;
  background: linear-gradient(90deg, rgba(7, 20, 15, 0.72), rgba(7, 20, 15, 0.05));
}

.wild.zoo-mode .nav-item {
  padding: 0.35rem 0.45rem;
}

.wild.zoo-mode .nav-zh {
  font-size: 13px;
}

.nav-item {
  display: block;
  width: 100%;
  text-align: left;
  text-decoration: none;
  background: transparent;
  color: inherit;
  border: 0;
  border-left: 2px solid transparent;
  padding: 0.45rem 0.6rem;
  cursor: pointer;
}

.nav-item.active {
  border-left-color: #d4b483;
  background: rgba(212, 180, 131, 0.1);
}

.nav-group-label {
  font-size: 11px;
  color: #d4b483;
  letter-spacing: 0.1em;
  padding: 0.5rem 0.6rem 0.2rem;
  margin-top: 0.3rem;
  border-top: 1px solid rgba(212, 180, 131, 0.18);
}

.nav-en {
  display: block;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #d4b483;
}

.nav-zh {
  font-size: 14px;
}

.pin {
  margin-left: 8px;
  background: rgba(7, 20, 15, 0.55);
  color: white;
  border: 0;
  border-radius: 999px;
  padding: 0.12rem 0.45rem;
  font-size: 11px;
  cursor: pointer;
  max-width: 110px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wild.zoo-mode .pin {
  background: rgba(30, 52, 64, 0.72);
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  /* 信息面板也是 z-index:2 且在 DOM 后面，标签要能点到就得压过它 */
  z-index: 3;
}

.pin.selected {
  background: rgba(212, 180, 131, 0.45);
}

/* 动物园是明亮天空，顶部文字和导航换成深色才看得清 */
.wild.zoo-mode .wild-top {
  left: 166px;
  right: 340px;
  color: #1e3440;
  /* 聚焦单品时背景可能是深色地面，白描边保证深色标题仍可读 */
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.95), 0 0 12px rgba(255, 255, 255, 0.65);
}

.wild.zoo-mode .wild-top p,
.wild.zoo-mode .stats {
  color: #35505c;
}

.wild.zoo-mode .kicker {
  color: #a9540b;
}

.wild.zoo-mode :deep(.pc-back),
.wild.zoo-mode .wm-link {
  background: rgba(255, 255, 255, 0.78);
  border-color: rgba(38, 58, 69, 0.18);
  color: #263a45;
}

.wild.zoo-mode :deep(.pc-back:hover),
.wild.zoo-mode .wm-link:hover {
  background: #fff;
  color: #111;
}

/* 动物园底栏：原区域切换按钮换成园区动物循环滚动带（尺寸与旧胶囊一致） */
.zoo-marquee {
  position: absolute;
  z-index: 3;
  left: 196px;
  right: 360px;
  bottom: 232px;
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(5px);
  overflow: hidden;
  /* 两端淡出，循环滚动时不会出现硬切口 */
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 26px, #000 calc(100% - 26px), transparent);
  mask-image: linear-gradient(90deg, transparent, #000 26px, #000 calc(100% - 26px), transparent);
}

.zoo-track {
  display: flex;
  gap: 6px;
  width: max-content;
  animation: zooScroll var(--dur, 40s) linear infinite;
}

/* 鼠标停在带上时暂停，方便点开某只动物；「减少动效」时整体停住 */
.zoo-marquee:hover .zoo-track,
.zoo-track.paused {
  animation-play-state: paused;
}

@keyframes zooScroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.zoo-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
  border: 0;
  background: #f0f4f8;
  color: #33404a;
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.zoo-chip:hover {
  background: #ff9800;
  color: #fff;
  transform: translateY(-3px);
}

.chip-emoji {
  font-size: 13px;
  line-height: 1;
}

/* 场景分类条：贴在标题下方，只筛选当前园区里的展品，不移动镜头 */
.scene-filter {
  position: absolute;
  z-index: 4;
  top: 150px;
  left: 166px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(38, 58, 69, 0.14);
  box-shadow: 0 5px 16px rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(5px);
}

.sf-name {
  padding-right: 4px;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: #6b7b84;
}

.sf-btn {
  border: 0;
  background: transparent;
  color: #33404a;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.sf-btn:hover { background: #e8f2f7; }
.sf-btn.on { background: #263a45; color: #fff; }

.wild.zoo-mode .dock {
  left: 166px;
  right: 340px;
  bottom: 26px;
  color: #2b3b45;
  padding: 5px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
  backdrop-filter: blur(5px);
}

.wild.zoo-mode .zoo-marquee {
  left: 166px;
  right: 340px;
  bottom: 74px;
}

/* 园区切换在左侧导航里，图鉴里不再重复一排生态区按钮 */
.wild.zoo-mode .gallery .filters .chip-btn {
  display: none;
}

.zoo-toast {
  position: absolute;
  z-index: 4;
  top: 96px;
  left: 50%;
  transform: translate(-50%, -6px);
  max-width: min(560px, 70vw);
  padding: 8px 20px;
  border-radius: 999px;
  background: rgba(255, 109, 0, 0.92);
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  text-align: center;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.zoo-toast.on {
  opacity: 1;
  transform: translate(-50%, 0);
}

.dossier {
  top: 108px;
  right: 0.6rem;
  width: min(316px, calc(100% - 1.6rem));
  max-height: calc(100% - 168px);
  overflow: auto;
  padding: 0.75rem;
  background: rgba(8, 22, 16, 0.72);
  border: 1px solid rgba(212, 180, 131, 0.25);
  border-radius: 14px;
  backdrop-filter: blur(4px);
}

.dossier.collapsed {
  width: 36px;
  height: 58px;
  min-height: auto;
  max-height: none;
  overflow: hidden;
  padding: 0;
  background: rgba(8, 22, 16, 0.55);
  border-color: rgba(212, 180, 131, 0.18);
  border-radius: 14px 0 0 14px;
  cursor: pointer;
}

.dossier-toggle {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 48px;
  border: 0;
  border-radius: 0 10px 10px 0;
  background: rgba(212, 180, 131, 0.55);
  color: #fff;
  font-size: 20px;
  line-height: 48px;
  text-align: center;
  cursor: pointer;
  z-index: 3;
}

.dossier.collapsed .dossier-toggle {
  border-radius: 10px 0 0 10px;
}

.dossier-toggle:hover {
  background: rgba(212, 180, 131, 0.8);
}

.portrait {
  width: 100%;
  height: 110px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 58px;
  line-height: 1;
  border-radius: 8px;
  background:
    radial-gradient(circle at 50% 32%, rgba(122, 214, 168, 0.22), rgba(8, 22, 16, 0) 68%),
    linear-gradient(180deg, rgba(22, 50, 38, 0.9), rgba(7, 20, 15, 0.95));
  border: 1px solid rgba(255, 255, 255, 0.08);
  user-select: none;
}

.en,
.latin {
  color: #d4b483;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.dossier h2 {
  margin: 0.15rem 0;
  font-size: 24px;
}

.dossier p {
  line-height: 1.5;
}

.dossier p.warn {
  color: #f0c9a0;
}

/* 详情面板里的形态参考图：第三方 3D 模型缩略图 */
.ref-shot {
  margin: 0.55rem 0 0.7rem;
}

.ref-shot img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: contain;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background:
    radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.96), rgba(228, 223, 213, 0.9));
}

.ref-shot figcaption {
  margin-top: 0.28rem;
  font-size: 11px;
  line-height: 1.35;
  color: rgba(231, 242, 234, 0.56);
  letter-spacing: 0.02em;
}

.dossier dl {
  display: grid;
  grid-template-columns: 3.2rem 1fr;
  gap: 0.35rem 0.5rem;
  font-size: 13px;
}

.dossier dt {
  color: rgba(231, 242, 234, 0.5);
}

.dossier dd {
  margin: 0;
}

/* 档案里可以下钻的字段：分类、保护 */
.dt-link {
  padding: 0;
  border: 0;
  background: none;
  color: #d4b483;
  font: inherit;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 3px;
}

.dt-link:hover {
  color: #f0d9a8;
}

.dt-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.6rem 0 0.2rem;
}

/* 区域（大洲/大洋）详情面板 */
.continent-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.3rem;
}

.continent-emoji {
  font-size: 36px;
  line-height: 1;
}

.continent-badge {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 0.1em;
  font-weight: 600;
}

.continent-badge.continent {
  background: rgba(212, 180, 131, 0.25);
  color: #d4b483;
  border: 1px solid rgba(212, 180, 131, 0.45);
}

.continent-badge.ocean {
  background: rgba(128, 180, 240, 0.2);
  color: #80b4f0;
  border: 1px solid rgba(128, 180, 240, 0.4);
}

.region-summary {
  font-size: 13px;
  line-height: 1.6;
  color: rgba(231, 242, 234, 0.9);
  margin: 0.4rem 0 0.8rem;
  padding: 0.6rem 0.7rem;
  background: rgba(212, 180, 131, 0.08);
  border-left: 2px solid #d4b483;
  border-radius: 0 6px 6px 0;
}

.geo-section {
  margin-top: 0.85rem;
  padding-top: 0.6rem;
  border-top: 1px solid rgba(212, 180, 131, 0.15);
}

.geo-title {
  font-size: 13px;
  font-weight: 600;
  color: #d4b483;
  margin-bottom: 0.4rem;
}

.geo-list {
  margin: 0;
  padding-left: 1.1rem;
  list-style: disc;
}

.geo-list li {
  font-size: 12.5px;
  line-height: 1.55;
  color: rgba(231, 242, 234, 0.85);
  margin-bottom: 0.2rem;
}

.geo-hint {
  font-size: 11px;
  color: rgba(231, 242, 234, 0.5);
  margin: 0.5rem 0 0;
}

.animal-preview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin-top: 0.3rem;
}

.animal-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 6px 2px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: inherit;
}

.animal-preview:hover {
  background: rgba(212, 180, 131, 0.2);
  border-color: rgba(212, 180, 131, 0.5);
  transform: translateY(-2px);
}

.ap-emoji {
  font-size: 22px;
  line-height: 1;
}

.ap-name {
  font-size: 10.5px;
  color: rgba(231, 242, 234, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.chips span,
.chip-btn,
.chain {
  border: 1px solid rgba(212, 180, 131, 0.4);
  border-radius: 999px;
  padding: 0.15rem 0.5rem;
  font-size: 12px;
}

.chip-btn,
.chain {
  display: block;
  width: 100%;
  margin: 0 0 0.4rem;
  text-align: left;
  color: inherit;
  background: transparent;
  cursor: pointer;
}

.chip-btn {
  width: auto;
  border-radius: 999px;
}

.chain.on {
  background: rgba(212, 180, 131, 0.22);
}

.chain.bad {
  border-color: #d07070;
}

.chain strong,
.chain span,
.chain em {
  display: block;
}

.chain span,
.chain em {
  font-style: normal;
  color: rgba(231, 242, 234, 0.68);
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin: 0.5rem 0 0.9rem;
}

.rank-row {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12.5px;
}

/* 当前物种所在的「纲」高亮，其余等级做对照 */
.rank-row.on {
  background: rgba(212, 180, 131, 0.16);
  border-color: rgba(212, 180, 131, 0.45);
}

.rank-name {
  flex: none;
  width: 3.4rem;
  font-weight: 600;
  color: #fff;
}

.rank-name em {
  display: block;
  font-style: normal;
  font-size: 10px;
  font-weight: 400;
  color: rgba(212, 180, 131, 0.7);
}

.rank-example {
  flex: none;
  color: #d8f34a;
}

.rank-note {
  color: rgba(231, 242, 234, 0.62);
}

.dossier label {
  display: block;
  margin: 0.4rem 0;
  font-size: 13px;
}

.dock {
  position: absolute;
  z-index: 2;
  left: 196px;
  right: 360px;
  bottom: 196px;
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
  font-size: 12px;
  color: #d4b483;
}

.dock select,
.dock input[type="range"] {
  margin-left: 0.35rem;
}

.solid,
.ghost {
  border-radius: 999px;
  padding: 0.32rem 0.7rem;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.solid {
  background: rgba(212, 180, 131, 0.22);
  border-color: rgba(212, 180, 131, 0.5);
}
.link-btn {
  display: inline-block;
  margin: 0 0 0.5rem;
  font-size: 0.82rem;
}

.gallery {
  left: 180px;
  right: 0;
  bottom: 0;
  height: 168px;
  padding: 0.45rem 0.7rem 0.6rem;
  background: linear-gradient(180deg, transparent, rgba(7, 20, 15, 0.92) 28%);
}

.filters {
  display: flex;
  gap: 0.4rem;
  margin-bottom: 0.4rem;
}

.filters input,
.filters select {
  background: rgba(0, 0, 0, 0.35);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  padding: 0.28rem 0.7rem;
}

.cards {
  display: flex;
  gap: 0.5rem;
  overflow: auto;
}

.card {
  flex: 0 0 104px;
  text-align: left;
  background: rgba(8, 22, 16, 0.8);
  color: inherit;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 0.26rem;
  cursor: pointer;
}

.card .thumb {
  width: 100%;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  line-height: 1;
  border-radius: 6px;
  background:
    radial-gradient(circle at 50% 30%, rgba(122, 214, 168, 0.2), rgba(8, 22, 16, 0) 70%),
    linear-gradient(180deg, rgba(20, 44, 34, 0.92), rgba(7, 20, 15, 0.96));
  user-select: none;
}

.card strong,
.card span,
.card em {
  display: block;
}

.card strong {
  font-size: 12px;
  line-height: 1.25;
}

.card span,
.card em {
  font-style: normal;
  font-size: 10px;
  color: rgba(231, 242, 234, 0.62);
}

:deep(.world-menu) {
  background: rgba(7, 20, 15, 0.72);
}

@media (max-width: 800px) {
  .wild-top,
  .gallery,
  .dock,
  .zoo-marquee {
    left: 0;
    right: 0;
  }

  .wild-nav {
    display: none;
  }

  /* 让开 top:52px 的 section-select，避免压住 kicker 和标题 */
  .wild-top {
    top: 96px;
  }

  .wild.zoo-mode .wild-top {
    left: 0.6rem;
    right: 0.6rem;
  }

  .wild.zoo-mode .dock {
    left: 0.6rem;
    right: 0.6rem;
    bottom: 20px;
  }

  .scene-filter {
    left: 0.6rem;
    top: 92px;
    max-width: calc(100vw - 1.2rem);
    overflow-x: auto;
  }

  /* 小屏动物带只保留一行，横向滚动由动画自己完成，不要再长高盖住时刻/天气。
     选择器要与 .wild.zoo-mode .zoo-marquee 同特异性，否则 bottom 会被覆盖。 */
  .wild.zoo-mode .zoo-marquee {
    left: 0.6rem;
    right: 0.6rem;
    bottom: 66px;
    border-radius: 18px;
  }

  .section-select {
    display: block;
    position: absolute;
    z-index: 3;
    top: 52px;
    left: 0.6rem;
    max-width: 46vw;
    background: rgba(7, 20, 15, 0.9);
    color: white;
    border: 1px solid rgba(212, 180, 131, 0.4);
    border-radius: 999px;
    padding: 0.3rem 0.6rem;
  }

  .stats,
  .wild-top p {
    display: none;
  }
}
</style>
