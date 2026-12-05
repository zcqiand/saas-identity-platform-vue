<script setup lang="ts">
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectPortal,
  SelectContent,
  SelectViewport,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
  SelectScrollUpButton,
  SelectScrollDownButton,
} from "reka-ui";
import { Check, ChevronDown, ChevronUp } from "lucide-vue-next";
import { cn } from "../../lib/utils";

interface SelectItemDef {
  value: string;
  label: string;
  disabled?: boolean;
}

interface Props {
  modelValue?: string;
  items: SelectItemDef[];
  placeholder?: string;
  disabled?: boolean;
  class?: string;
  /** 触发按钮 id（crud-dialog 以 crud-field-<name> 寻址） */
  id?: string;
  /** 触发按钮 data-testid（同上；reka SelectRoot 无 DOM，attrs 穿不透，显式转发） */
  testId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: "请选择",
});

defineEmits<{
  "update:modelValue": [value: string];
}>();

// reka-ui 禁止 SelectItem value=""（空串保留给「清空选择→显示 placeholder」语义，
// 见 SelectItem setup 断言）。「（无，顶级）」这类顶级占位项 value 恰是 ""——
// 组件内部映射到哨兵值出惊入选项，选回时再映射回 ""，对外契约（v-model）不变。
const EMPTY_SENTINEL = "__select_empty__";
const toItemValue = (v: string) => (v === "" ? EMPTY_SENTINEL : v);
const fromItemValue = (v: string) => (v === EMPTY_SENTINEL ? "" : v);
</script>

<template>
  <SelectRoot
    :model-value="props.modelValue"
    :disabled="props.disabled"
    @update:model-value="(v) => $emit('update:modelValue', fromItemValue(v))"
  >
    <SelectTrigger
      :id="props.id"
      :data-testid="props.testId"
      :class="
        cn(
          'flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
          props.class,
        )
      "
    >
      <SelectValue :placeholder="props.placeholder">
        <!-- reka SelectValue 在内容未挂载时不解析已选值文本（回落 placeholder），
             显式按 items 渲染选中项 label，保证编辑回显可靠 -->
        {{ props.items.find((i) => i.value === props.modelValue)?.label }}
      </SelectValue>
      <SelectIcon as-child>
        <ChevronDown class="h-4 w-4 opacity-50" />
      </SelectIcon>
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        :class="
          cn(
            'relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          )
        "
      >
        <SelectScrollUpButton class="flex cursor-default items-center justify-center py-1">
          <ChevronUp class="h-4 w-4" />
        </SelectScrollUpButton>
        <SelectViewport class="p-1">
          <SelectItem
            v-for="item in props.items"
            :key="item.value"
            :value="toItemValue(item.value)"
            :disabled="item.disabled"
            :class="
              cn(
                'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
              )
            "
          >
            <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
              <SelectItemIndicator>
                <Check class="h-4 w-4" />
              </SelectItemIndicator>
            </span>
            <SelectItemText>{{ item.label }}</SelectItemText>
          </SelectItem>
        </SelectViewport>
        <SelectScrollDownButton class="flex cursor-default items-center justify-center py-1">
          <ChevronDown class="h-4 w-4" />
        </SelectScrollDownButton>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
