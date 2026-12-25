<template>
  <li class="lnode" :data-gen="node.gen">
    <div class="node">
      <button class="node-toggle" :class="{ leaf: !hasVisibleChildren }" :disabled="!hasVisibleChildren"
        :aria-label="hasVisibleChildren ? '折叠或展开分支' : '无下级'"
        @click="collapsed = !collapsed">
        {{ hasVisibleChildren ? (collapsed ? '+' : '−') : '·' }}
      </button>
      <div class="node-body">
        <div class="node-line1">
          <span class="node-gen">{{ node.gen }}世</span>
          <router-link class="node-name" :to="personPath">{{ node.name }}</router-link>
          <span class="node-zi">{{ (node.alias || [])[0] || '' }}</span>
          <span class="node-years">{{ node.years }}</span>
        </div>
        <div class="node-line2">
          <span v-if="node.rank">{{ node.rank }}</span>
          <span v-if="node.spouse">{{ node.spouse }}</span>
          <router-link v-if="!editable && node.child_count > 0 && !hasVisibleChildren" class="tree-more"
            :to="expandTo">
            展开此支 ›
          </router-link>
          <router-link v-if="editable" class="tree-more" :to="'/persons/' + node.id">打开 ›</router-link>
        </div>
      </div>
    </div>
    <ul v-if="hasVisibleChildren && !collapsed">
      <LineageNode v-for="c in node.children" :key="c.id" :node="c" :genealogy-id="genealogyId" :editable="editable" />
    </ul>
  </li>
</template>

<script setup>
import { ref, computed } from 'vue';
const props = defineProps({
  node: { type: Object, required: true },
  genealogyId: { type: String, default: '' },
  editable: { type: Boolean, default: false },
});
const collapsed = ref(false);
const hasVisibleChildren = computed(() => !!(props.node.children && props.node.children.length));
const personPath = computed(() => (props.editable ? '/persons/' : '/view/person/') + props.node.id);
const expandTo = computed(() => (
  props.genealogyId
    ? { path: '/view/tree/' + props.genealogyId, query: { root: props.node.id, depth: '12' } }
    : { path: '/view/person/' + props.node.id, query: { kin: 'descendants', chart: 'tree' }, hash: '#lineage' }
));
</script>
