use enumflags2::bitflags;
use serde::{Deserialize, Serialize};
use specta::Type;
use strum::{AsRefStr, Display, EnumString, IntoStaticStr};

// TODO: when support sing-box, remove this struct
#[bitflags]
#[repr(u8)]
#[derive(
    Debug,
    Clone,
    Copy,
    Deserialize,
    Serialize,
    PartialEq,
    Eq,
    Type,
    Display,
    AsRefStr,
    EnumString,
    IntoStaticStr,
)]
#[strum(serialize_all = "kebab-case")]
pub enum ClashCore {
    #[serde(rename = "mihomo", alias = "clash-meta")]
    Mihomo,
}

impl ClashCore {
    /// The core's sidecar and executable name, without the platform suffix.
    /// Differs from `Display`, which renders `ClashPremium` as `clash-premium`.
    pub fn binary_name(&self) -> &'static str {
        match self {
            ClashCore::Mihomo => "mihomo",
        }
    }

    /// The agent skills the core's release archive ships under `skills/`. Each skill
    /// drives the executable of the same name, two directories above its folder.
    pub fn agent_skills(&self) -> &'static [&'static str] {
        match self {
          ClashCore::Mihomo => &[],
        }
    }
}

impl Default for ClashCore {
    fn default() -> Self {
        match cfg!(feature = "default-meta") {
            false => Self::Mihomo,
            true => Self::Mihomo,
        }
    }
}

impl From<&ClashCore> for nyanpasu_utils::core::CoreType {
    fn from(core: &ClashCore) -> Self {
        match core {
            ClashCore::Mihomo => {
                nyanpasu_utils::core::CoreType::Clash(nyanpasu_utils::core::ClashCoreType::Mihomo)
            },
        }
    }
}

#[derive(Debug, thiserror::Error)]
#[error("unsupported core type: {0}")]
pub struct UnsupportedCoreTypeError(pub nyanpasu_utils::core::CoreType);

impl TryFrom<&nyanpasu_utils::core::CoreType> for ClashCore {
    type Error = UnsupportedCoreTypeError;

    fn try_from(core: &nyanpasu_utils::core::CoreType) -> Result<Self, Self::Error> {
        match core {
            nyanpasu_utils::core::CoreType::Clash(clash) => match clash {
                nyanpasu_utils::core::ClashCoreType::Mihomo => Ok(ClashCore::Mihomo),
            },
            _ => Err(UnsupportedCoreTypeError(core.clone())),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The names mirror the `bundle.externalBin` sidecar list in
    /// `backend/tauri/tauri.conf.json`; change both together.
    #[test]
    fn binary_name_is_the_sidecar_name_of_every_core() {
        let cases = [
           (ClashCore::Mihomo, "mihomo"),
        ];
        assert_eq!(cases.len(), enumflags2::BitFlags::<ClashCore>::all().len());
        for (core, name) in cases {
            assert_eq!(core.binary_name(), name, "{core:?}");
        }
    }
}
