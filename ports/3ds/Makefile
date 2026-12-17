#---------------------------------------------------------------------------------
# Boku no Hoshi — Nintendo 3DS
# Based on the current devkitPro 3DS application template.
#---------------------------------------------------------------------------------
.SUFFIXES:

ifeq ($(strip $(DEVKITARM)),)
$(error "DEVKITARM is not set. Install devkitARM through devkitPro.")
endif

TOPDIR ?= $(CURDIR)
include $(DEVKITARM)/3ds_rules

TARGET       := boku-no-hoshi
BUILD        := build
SOURCES      := source
DATA         := data
INCLUDES     := include
GRAPHICS     := gfx
GFXBUILD     := $(BUILD)
ROMFS        := romfs

APP_TITLE       := Boku no Hoshi
APP_DESCRIPTION := Hrmnx rhythm game
APP_AUTHOR      := Hrmnx Entertainment

ARCH         := -march=armv6k -mtune=mpcore -mfloat-abi=hard -mtp=soft
CFLAGS       := -g -Wall -Wextra -O2 -mword-relocations -ffunction-sections $(ARCH)
CFLAGS       += $(foreach dir,$(INCLUDES),-I$(CURDIR)/$(dir)) -D__3DS__
CXXFLAGS     := $(CFLAGS) -fno-rtti -fno-exceptions -std=gnu++11
ASFLAGS      := -g $(ARCH)
LDFLAGS      := -specs=3dsx.specs -g $(ARCH) -Wl,-Map,$(notdir $*.map)
LIBS         := -lctru -lm
LIBDIRS      := $(CTRULIB)
