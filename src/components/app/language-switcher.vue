<script setup lang="ts">
// 界面语言切换器（六语，2026-12-26 登录页镜像波）。
// 视觉对齐 BackendBadge（DropdownMenu + 图标 + 当前语言）；选择写 localStorage
// （saas.locale）+ cookie + <html lang>，登录页与内页下一帧即生效。
// 切换器面不挂功能 ID（1.A⑯ 先例：dev/UI 设施工具）。
import { computed } from "vue";
import { Check, ChevronsUpDown, Globe } from "lucide-vue-next";
import Button from "../ui/button.vue";
import {
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuPortal,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "reka-ui";
import { LANGUAGE_NAMES, LOCALES } from "../../i18n";
import { useI18n } from "../../i18n/use-i18n";

const props = withDefaults(defineProps<{ variant?: "sidebar" | "plain" }>(), {
  variant: "plain",
});

const { locale, setLocale, t } = useI18n();

const wrapperClass = computed(() =>
  props.variant === "sidebar" ? "w-full px-2 py-1 text-xs" : "w-full text-xs",
);
const triggerClass = computed(() =>
  props.variant === "sidebar"
    ? "w-full justify-between gap-2 border border-white/20 bg-transparent text-white/80 hover:bg-white/10 hover:text-white"
    : "w-full justify-between gap-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
);
</script>

<template>
  <div :class="wrapperClass" data-testid="language-switcher">
    <DropdownMenuRoot>
      <DropdownMenuTrigger as-child>
        <Button type="button" variant="ghost" size="sm" :class="triggerClass">
          <span class="flex min-w-0 items-center gap-2">
            <Globe class="h-4 w-4 shrink-0 text-slate-500" />
            <span class="truncate font-medium">{{ LANGUAGE_NAMES[locale] }}</span>
          </span>
          <ChevronsUpDown class="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent align="start" :side-offset="4" class="w-56">
          <DropdownMenuLabel>{{ t("language.switch") }}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            v-for="code in LOCALES"
            :key="code"
            class="cursor-pointer"
            :data-testid="`language-option-${code}`"
            @select="setLocale(code)"
          >
            <span class="flex-1">{{ LANGUAGE_NAMES[code] }}</span>
            <Check v-if="locale === code" class="h-4 w-4 shrink-0" />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
