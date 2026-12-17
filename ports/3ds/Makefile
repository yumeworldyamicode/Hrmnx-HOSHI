#---------------------------------------------------------------------------------
# Boku no Hoshi — Nintendo 3DS
#---------------------------------------------------------------------------------
ifeq ($(strip $(DEVKITPRO)),)
$(error "DEVKITPRO is not set. Install devkitPro and run this from its MSYS2 environment.")
endif

ifeq ($(strip $(DEVKITARM)),)
$(error "DEVKITARM is not set. Install devkitARM through devkitPro.")
endif

include $(DEVKITARM)/3ds_rules

TARGET      := boku-no-hoshi
BUILD       := build
SOURCES     := source
DATA        := data
INCLUDES    := include
ROMFS       := romfs

ARCH        := -march=armv6k -mtune=mpcore -mfloat-abi=hard -mtp=soft
CFLAGS      := -g -Wall -Wextra -O2 -mword-relocations -ffunction-sections $(ARCH)
CFLAGS      += $(foreach dir,$(INCLUDES),-I$(CURDIR)/$(dir)) -D__3DS__
CXXFLAGS    := $(CFLAGS) -fno-rtti -fno-exceptions
LDFLAGS     := -specs=3dsx.specs -g $(ARCH) -Wl,-Map,$(notdir $*.map)
LIBS        := -lctru

ifeq ($(strip $(ICON)),)
ICON        := icon.png
endif

# Include assets in the application RomFS when present.
ifneq ($(wildcard $(ROMFS)),)
ROMFS       := $(ROMFS)
endif

include $(DEVKITPRO)/devkitARM/base_rules
